import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { withTransaction } from '../database/pool';
import { AuthPayload, UserRole } from '../middlewares/auth.middleware';
import {
  createAccountRecord,
  createUserRecord,
  findAccountByUserId,
  findAccountByUsername,
  findUserById,
  findUserByPhoneOrCccd,
} from '../models/auth.model';
import { AppError } from '../utils/errors';
import { LoginInput, RegisterInput } from '../validators/auth.validator';

function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export async function login(input: LoginInput) {
  const account = await findAccountByUsername(input.username);
  if (!account || !account.is_active) {
    throw new AppError('Tài khoản hoặc mật khẩu không chính xác', 401, 'INVALID_CREDENTIALS');
  }

  const valid = await bcrypt.compare(input.password, account.password_hash);
  if (!valid) {
    throw new AppError('Tài khoản hoặc mật khẩu không chính xác', 401, 'INVALID_CREDENTIALS');
  }

  const payload: AuthPayload = {
    userId: account.user_id,
    accountId: account.account_id,
    username: account.username,
    role: account.role,
    fullName: account.full_name,
  };

  return {
    token: signToken(payload),
    user: {
      id: account.user_id,
      username: account.username,
      fullName: account.full_name,
      phone: account.phone,
      cccd: account.cccd,
      hometown: account.hometown,
      role: account.role,
    },
  };
}

export async function register(input: RegisterInput) {
  const passwordHash = await bcrypt.hash(input.password, 10);
  const generatedCccd =
    input.cccd ?? `079${Date.now().toString().slice(-9)}`;

  const result = await withTransaction(async (client) => {
    const existingByUsername = await findAccountByUsername(input.username);
    if (existingByUsername) {
      throw new AppError('Tên đăng nhập hoặc SĐT đã được sử dụng', 409, 'USERNAME_EXISTS');
    }

    let userId: number;
    let role: UserRole = input.role;
    let fullName = input.fullName;

    const existingUser = await findUserByPhoneOrCccd(client, input.phone, generatedCccd);
    if (existingUser) {
      // R4: Each user can link to at most 1 account
      const linkedAccount = await findAccountByUserId(client, existingUser.id);
      if (linkedAccount) {
        throw new AppError(
          'Người dùng này đã có tài khoản liên kết trong hệ thống (R4)',
          409,
          'ACCOUNT_ALREADY_LINKED'
        );
      }
      userId = existingUser.id;
      role = existingUser.role;
    } else {
      const createdUser = await createUserRecord(client, {
        fullName: input.fullName,
        phone: input.phone,
        cccd: generatedCccd,
        hometown: input.hometown ?? '',
        role: input.role,
      });
      userId = createdUser.id;
      role = createdUser.role;
      fullName = createdUser.full_name;
    }

    const account = await createAccountRecord(client, {
      userId,
      username: input.username,
      passwordHash,
    });

    const payload: AuthPayload = {
      userId,
      accountId: account.id,
      username: account.username,
      role,
      fullName,
    };

    return {
      token: signToken(payload),
      user: {
        id: userId,
        username: account.username,
        fullName,
        phone: input.phone,
        role,
      },
    };
  });

  return result;
}

export async function getMe(userId: number) {
  const user = await findUserById(userId);
  if (!user) {
    throw new AppError('Không tìm thấy thông tin người dùng', 404, 'USER_NOT_FOUND');
  }
  return {
    id: user.id,
    username: user.username,
    fullName: user.full_name,
    phone: user.phone,
    cccd: user.cccd,
    hometown: user.hometown,
    role: user.role,
  };
}
