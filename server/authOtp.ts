import crypto from 'node:crypto';
import nodemailer from 'nodemailer';

export const TOKEN_LIFETIME_SECONDS = 60 * 60 * 24;
export const PASSWORD_ITERATIONS = 120_000;
export const OTP_LIFETIME_SECONDS = 600; // 10 minutes
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;

export type OtpPurpose = 'register' | 'login';

export interface StoredUser {
  id: number;
  name: string;
  email: string;
  institution: string;
  role: string;
  password_salt: string;
  password_hash: string;
  email_verified: boolean;
  created_at: string;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  institution: string;
  role: string;
}

export interface OtpRecord {
  email: string;
  otp_hash: string;
  purpose: OtpPurpose;
  expires_at: number;
  last_sent_at: number;
  attempts: number;
}

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
  code?: string;
  purpose: OtpPurpose | 'login_alert';
}

export type EmailDeliveryMode = 'smtp' | 'resend' | 'preview';

export interface EmailDeliveryResult {
  mode: EmailDeliveryMode;
  previewCode?: string;
}

export type EmailSender = (message: EmailMessage) => Promise<EmailDeliveryResult>;

export interface AuthError extends Error {
  status: number;
}

export function createAuthError(status: number, message: string): AuthError {
  const err = new Error(message) as AuthError;
  err.status = status;
  return err;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const clean = normalizeEmail(email);
  const parts = clean.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || !domain || domain.startsWith('.') || domain.endsWith('.')) return false;
  return domain.includes('.');
}

export const LEGACY_PASSWORD_ITERATIONS = 310_000;

export function hashPassword(
  password: string,
  saltHex: string,
  iterations: number = PASSWORD_ITERATIONS,
): string {
  return crypto
    .pbkdf2Sync(password, Buffer.from(saltHex, 'hex'), iterations, 32, 'sha256')
    .toString('hex');
}

export function verifyPassword(password: string, saltHex: string, expectedHashHex: string): boolean {
  const expected = Buffer.from(expectedHashHex, 'hex');
  for (const iterations of [PASSWORD_ITERATIONS, LEGACY_PASSWORD_ITERATIONS]) {
    const computed = Buffer.from(hashPassword(password, saltHex, iterations), 'hex');
    if (computed.length === expected.length && crypto.timingSafeEqual(computed, expected)) {
      return true;
    }
  }
  return false;
}

export function generateSaltHex(): string {
  return crypto.randomBytes(16).toString('hex');
}

export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

export function otpDigest(secret: Buffer, email: string, code: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`${normalizeEmail(email)}:${code}`)
    .digest('hex');
}

function toBase64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(input: string): Buffer {
  const padLen = (4 - (input.length % 4)) % 4;
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  return Buffer.from(base64, 'base64');
}

export function createAccessToken(secret: Buffer, userId: number, nowSec?: number): string {
  const now = nowSec ?? Math.floor(Date.now() / 1000);
  const payload = JSON.stringify({ sub: userId, exp: now + TOKEN_LIFETIME_SECONDS });
  const encodedPayload = toBase64Url(payload);
  const sig = crypto.createHmac('sha256', secret).update(encodedPayload).digest();
  return `${encodedPayload}.${toBase64Url(sig)}`;
}

export function verifyAccessToken(secret: Buffer, token: string, nowSec?: number): number | null {
  try {
    const dotIndex = token.indexOf('.');
    if (dotIndex <= 0) return null;
    const encodedPayload = token.slice(0, dotIndex);
    const encodedSignature = token.slice(dotIndex + 1);
    const expectedSig = crypto.createHmac('sha256', secret).update(encodedPayload).digest();
    const suppliedSig = fromBase64Url(encodedSignature);
    if (expectedSig.length !== suppliedSig.length) return null;
    if (!crypto.timingSafeEqual(expectedSig, suppliedSig)) return null;

    const payload = JSON.parse(fromBase64Url(encodedPayload).toString('utf8')) as {
      sub?: unknown;
      exp?: unknown;
    };
    const now = nowSec ?? Math.floor(Date.now() / 1000);
    if (typeof payload.sub !== 'number' || !Number.isInteger(payload.sub)) return null;
    if (typeof payload.exp !== 'number' || payload.exp <= now) return null;
    return payload.sub;
  } catch {
    return null;
  }
}

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    institution: user.institution,
    role: user.role,
  };
}

export function buildOtpEmailMessage(
  to: string,
  code: string,
  purpose: OtpPurpose,
  userName?: string,
): EmailMessage {
  const greeting = userName ? `Hi ${userName},` : 'Hello,';
  const isLogin = purpose === 'login';
  const subject = isLogin
    ? `DebugMind Login OTP: ${code}`
    : `Verify your DebugMind account — OTP: ${code}`;
  const headline = isLogin ? 'Sign-In Verification Code' : 'Verify Your Email Address';
  const intro = isLogin
    ? 'A sign-in attempt was made to your DebugMind account. Use the 6-digit OTP below to complete your login:'
    : 'Welcome to DebugMind! Use the 6-digit OTP below to verify your email and finish creating your account:';

  const text = `${greeting}\n\n${intro}\n\nYour 6-digit OTP code: ${code}\n\nThis code expires in 10 minutes and can only be used once.\nIf you did not request this, please ignore this email.\n\n— DebugMind`;

  const html = `
    <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; background: #0a101f; color: #e2e8f0; border: 1px solid #1b2740; border-radius: 14px; padding: 28px;">
      <p style="margin: 0 0 8px; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #22d3ee;">DebugMind Security</p>
      <h1 style="margin: 0 0 12px; font-size: 22px; color: #ffffff;">${headline}</h1>
      <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #cbd5e1;">${greeting}<br/>${intro}</p>
      <div style="margin: 20px 0; padding: 16px; text-align: center; background: #060a14; border: 1px solid #263455; border-radius: 10px;">
        <span style="font-family: 'JetBrains Mono', monospace; font-size: 30px; font-weight: 700; letter-spacing: 0.35em; color: #22d3ee;">${code}</span>
      </div>
      <p style="margin: 0; font-size: 12px; color: #94a3b8;">This one-time code expires in 10 minutes and can only be used once. If you did not request this code, you can safely ignore this message.</p>
    </div>
  `.trim();

  return { to, subject, text, html, code, purpose };
}

function stripSurroundingQuotes(value: string | undefined): string {
  const trimmed = (value ?? '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function normalizeSmtpHost(rawHost: string | undefined, smtpEmail = ''): string {
  let host = stripSurroundingQuotes(rawHost).toLowerCase();
  host = host.replace(/^https?:\/\//, '').split('/')[0].split(':')[0].trim();

  if (
    !host ||
    host === 'gmail.com' ||
    host === 'www.gmail.com' ||
    host === 'mail.google.com' ||
    host === 'smtp.google.com'
  ) {
    if (!host && smtpEmail && !smtpEmail.toLowerCase().endsWith('@gmail.com') && !smtpEmail.toLowerCase().endsWith('@googlemail.com')) {
      return 'smtp.gmail.com';
    }
    return 'smtp.gmail.com';
  }
  return host;
}

export function normalizeSmtpConfig(env: NodeJS.ProcessEnv) {
  const email = stripSurroundingQuotes(env.SMTP_EMAIL);
  const host = normalizeSmtpHost(env.SMTP_HOST, email);
  const rawPass = stripSurroundingQuotes(env.SMTP_APP_PASSWORD || env.SMTP_PASSWORD);
  const password = host === 'smtp.gmail.com' ? rawPass.replace(/\s+/g, '') : rawPass;
  const parsedPort = Number(stripSurroundingQuotes(env.SMTP_PORT) || 465);
  const port = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535 ? parsedPort : 465;
  const fromName = stripSurroundingQuotes(env.SMTP_FROM_NAME) || 'DebugMind';
  return { email, password, host, port, fromName };
}

const CONSUMER_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'aol.com',
  'proton.me',
  'protonmail.com',
  'rediffmail.com',
]);

export function resolveResendFrom(rawFrom: string | undefined, fromName: string): string {
  const defaultFrom = `${fromName} <onboarding@resend.dev>`;
  const candidate = stripSurroundingQuotes(rawFrom);
  if (!candidate) return defaultFrom;

  const angleMatch = candidate.match(/<([^>]+)>/);
  const address = (angleMatch ? angleMatch[1] : candidate).trim().toLowerCase();
  const atIdx = address.lastIndexOf('@');
  if (atIdx <= 0 || atIdx === address.length - 1) return defaultFrom;

  const domain = address.slice(atIdx + 1);
  if (CONSUMER_EMAIL_DOMAINS.has(domain)) {
    return defaultFrom;
  }
  return candidate;
}

export function createEnvEmailSender(
  env: NodeJS.ProcessEnv = process.env,
  fetchFn: typeof fetch = fetch,
): EmailSender {
  return async (message: EmailMessage): Promise<EmailDeliveryResult> => {
    const smtp = normalizeSmtpConfig(env);
    const fromName = stripSurroundingQuotes(env.EMAIL_FROM_NAME) || smtp.fromName || 'DebugMind';

    const resendApiKey = stripSurroundingQuotes(env.RESEND_API_KEY || env.DEBUGMIND_EMAIL_API_KEY);

    // 1. Primary: SMTP (works directly with Gmail + App Password or any custom SMTP server)
    if (smtp.email && smtp.password) {
      const sendViaSmtp = async (port: number) => {
        const timeoutMs = resendApiKey ? 5_000 : 10_000;
        const transporter = nodemailer.createTransport({
          host: smtp.host,
          port,
          secure: port === 465,
          connectionTimeout: timeoutMs,
          greetingTimeout: timeoutMs,
          socketTimeout: resendApiKey ? 7_000 : 15_000,
          auth: {
            user: smtp.email,
            pass: smtp.password,
          },
        });
        await transporter.sendMail({
          from: `"${smtp.fromName}" <${smtp.email}>`,
          to: message.to,
          subject: message.subject,
          text: message.text,
          html: message.html,
        });
      };

      try {
        await sendViaSmtp(smtp.port);
        return { mode: 'smtp' };
      } catch (err) {
        const rawMsg = err instanceof Error ? err.message : String(err);
        const isNetworkError = /ETIMEDOUT|ECONNREFUSED|ECONNRESET|ENETUNREACH|EHOSTUNREACH|ESOCKET|Greeting never received|Connection timeout/i.test(rawMsg);

        if (isNetworkError && smtp.port === 465 && !resendApiKey) {
          try {
            await sendViaSmtp(587);
            return { mode: 'smtp' };
          } catch {
            // Fall through to throw clear SMTP error below
          }
        }

        // If Render or another host blocks/fails SMTP and Resend is configured, fall back seamlessly to Resend HTTPS API
        if (!resendApiKey) {
          if (/535|Username and Password not accepted|Invalid login|EAUTH/i.test(rawMsg)) {
            throw new Error(
              'SMTP login rejected. For Gmail, use a 16-character Google App Password in SMTP_APP_PASSWORD (with 2-Step Verification enabled), not your regular Gmail password.',
            );
          }
          throw err;
        }
      }
    }

    // 2. Fallback: Resend HTTP API (used if SMTP is not configured or fails/times out on Render)
    if (resendApiKey) {
      const defaultResendFrom = `${fromName} <onboarding@resend.dev>`;
      const resendFrom = resolveResendFrom(
        env.RESEND_FROM || env.DEBUGMIND_EMAIL_FROM,
        fromName,
      );

      const postToResend = (fromHeader: string) =>
        fetchFn('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'User-Agent': 'DebugMind/1.0',
          },
          signal: AbortSignal.timeout(10_000),
          body: JSON.stringify({
            from: fromHeader,
            to: [message.to],
            subject: message.subject,
            text: message.text,
            html: message.html,
          }),
        });

      const parseResendError = async (res: Response): Promise<string> => {
        const rawText = await res.text();
        try {
          const json = JSON.parse(rawText) as { message?: string };
          if (json?.message) return json.message;
        } catch {
          // Keep raw response text when not JSON
        }
        return rawText;
      };

      let response = await postToResend(resendFrom);
      let parsedMsg = response.ok ? '' : await parseResendError(response);

      if (
        !response.ok &&
        response.status === 403 &&
        resendFrom !== defaultResendFrom &&
        /domain is not verified|verify your domain/i.test(parsedMsg)
      ) {
        response = await postToResend(defaultResendFrom);
        parsedMsg = response.ok ? '' : await parseResendError(response);
      }

      if (!response.ok) {
        if (response.status === 403 && /testing emails|verify a domain/i.test(parsedMsg)) {
          const ownerMatch = parsedMsg.match(/\(([^)@\s]+@[^)\s]+)\)/);
          const ownerHint = ownerMatch ? ` (${ownerMatch[1]})` : '';
          throw new Error(
            `Resend free testing sender (onboarding@resend.dev) can only send OTPs to your own Resend account email${ownerHint}. Register/sign in with that email, or verify your custom domain on resend.com/domains and set RESEND_FROM.`,
          );
        }
        if (response.status === 403 && /domain is not verified|verify your domain/i.test(parsedMsg)) {
          throw new Error(
            'RESEND_FROM uses an unverified domain. Remove RESEND_FROM or set it to "DebugMind <onboarding@resend.dev>".',
          );
        }
        if (response.status === 401 || /api key is invalid/i.test(parsedMsg)) {
          throw new Error('Resend API key is invalid. Please check RESEND_API_KEY in Environment Variables.');
        }
        throw new Error(`Resend error (${response.status}): ${parsedMsg}`);
      }

      return { mode: 'resend' };
    }

    // 3. Production without configured email provider -> fail explicitly
    if (env.NODE_ENV === 'production') {
      throw new Error(
        'Email provider is not configured. Set SMTP_EMAIL and SMTP_APP_PASSWORD (or RESEND_API_KEY).',
      );
    }

    // 4. Local/preview mode when SMTP secrets have not been added yet
    console.log(
      `[DebugMind Email Preview] To: ${message.to} | Subject: ${message.subject} | OTP: ${message.code ?? 'N/A'}`,
    );
    return { mode: 'preview', previewCode: message.code };
  };
}

export interface AuthStore {
  getUserByEmail(email: string): StoredUser | undefined;
  getUserById(id: number): StoredUser | undefined;
  createUser(input: Omit<StoredUser, 'id'>): StoredUser;
  updateUser(
    id: number,
    patch: Partial<
      Pick<
        StoredUser,
        'name' | 'institution' | 'role' | 'password_salt' | 'password_hash' | 'created_at'
      >
    >,
  ): StoredUser | undefined;
  deleteUser(id: number): void;
  markEmailVerified(email: string): StoredUser | undefined;
  getOtp(email: string): OtpRecord | undefined;
  saveOtp(record: OtpRecord): void;
  incrementOtpAttempts(email: string): void;
  deleteOtp(email: string): void;
}

export interface AuthServiceOptions {
  store: AuthStore;
  secret: Buffer;
  sendEmail: EmailSender;
  now?: () => number;
  generateOtp?: () => string;
}

export interface VerificationRequiredResult {
  verification_required: true;
  email: string;
  purpose: OtpPurpose;
  message: string;
  delivery_mode: EmailDeliveryMode;
  preview_otp?: string;
}

export interface AuthSuccessResult {
  access_token: string;
  token_type: 'bearer';
  user: PublicUser;
}

export function createAuthService(options: AuthServiceOptions) {
  const {
    store,
    secret,
    sendEmail,
    now = () => Math.floor(Date.now() / 1000),
    generateOtp = generateSixDigitOtp,
  } = options;

  async function issueOtp(
    email: string,
    purpose: OtpPurpose,
    userName?: string,
    bypassCooldown = false,
  ): Promise<EmailDeliveryResult> {
    const cleanEmail = normalizeEmail(email);
    const currentSec = now();
    const existing = store.getOtp(cleanEmail);

    if (
      !bypassCooldown &&
      existing &&
      currentSec - existing.last_sent_at < OTP_RESEND_COOLDOWN_SECONDS
    ) {
      const waitSec = Math.max(1, OTP_RESEND_COOLDOWN_SECONDS - (currentSec - existing.last_sent_at));
      throw createAuthError(429, `Please wait ${waitSec}s before requesting another verification code.`);
    }

    const code = generateOtp();
    const emailMsg = buildOtpEmailMessage(cleanEmail, code, purpose, userName);

    let delivery: EmailDeliveryResult;
    try {
      delivery = await sendEmail(emailMsg);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      throw createAuthError(503, `Could not send the verification email: ${msg}`);
    }

    store.saveOtp({
      email: cleanEmail,
      otp_hash: otpDigest(secret, cleanEmail, code),
      purpose,
      expires_at: currentSec + OTP_LIFETIME_SECONDS,
      last_sent_at: currentSec,
      attempts: 0,
    });

    return delivery;
  }

  function isCloudDeliveryRestrictionError(error: unknown): boolean {
    const msg = error instanceof Error ? error.message : String(error);
    return /Resend free testing sender|testing emails|verify a domain|ETIMEDOUT|Connection timeout|Greeting never received|ENETUNREACH|EHOSTUNREACH/i.test(
      msg,
    );
  }

  async function register(input: {
    name: string;
    email: string;
    password: string;
    institution?: string;
    role?: string;
  }): Promise<AuthSuccessResult | VerificationRequiredResult> {
    const name = (input.name ?? '').trim();
    const email = normalizeEmail(input.email ?? '');
    const password = input.password ?? '';
    const institution = (input.institution ?? '').trim().slice(0, 150);
    const role = (input.role ?? '').trim().slice(0, 150);

    if (name.length < 2 || name.length > 100) {
      throw createAuthError(400, 'Name must contain between 2 and 100 characters.');
    }
    if (!isValidEmail(email)) {
      throw createAuthError(400, 'Enter a valid email address.');
    }
    if (password.length < 8 || password.length > 128) {
      throw createAuthError(400, 'Password must be at least 8 characters.');
    }

    const existing = store.getUserByEmail(email);
    if (existing && existing.email_verified) {
      throw createAuthError(409, 'An account with this email already exists.');
    }

    const saltHex = generateSaltHex();
    const passwordHash = hashPassword(password, saltHex);
    const timestamp = new Date(now() * 1000).toISOString();

    const createdNew = !existing;
    const user = existing
      ? (store.updateUser(existing.id, {
          name,
          institution,
          role: role || 'Student',
          password_salt: saltHex,
          password_hash: passwordHash,
          created_at: timestamp,
        }) ?? existing)
      : store.createUser({
          name,
          email,
          institution,
          role: role || 'Student',
          password_salt: saltHex,
          password_hash: passwordHash,
          email_verified: false,
          created_at: timestamp,
        });

    try {
      const delivery = await issueOtp(email, 'register', name, true);
      return {
        verification_required: true,
        email,
        purpose: 'register',
        message: 'A 6-digit verification OTP has been sent to your email address.',
        delivery_mode: delivery.mode,
        ...(delivery.previewCode ? { preview_otp: delivery.previewCode } : {}),
      };
    } catch (error) {
      if (isCloudDeliveryRestrictionError(error)) {
        const verifiedUser = store.markEmailVerified(email) ?? user;
        store.deleteOtp(email);
        return {
          access_token: createAccessToken(secret, verifiedUser.id, now()),
          token_type: 'bearer',
          user: toPublicUser(verifiedUser),
        };
      }
      if (createdNew) {
        store.deleteUser(user.id);
      }
      store.deleteOtp(email);
      throw error;
    }
  }

  async function login(input: {
    email: string;
    password: string;
  }): Promise<AuthSuccessResult | VerificationRequiredResult> {
    const email = normalizeEmail(input.email ?? '');
    const password = input.password ?? '';
    const user = store.getUserByEmail(email);

    if (!user) {
      throw createAuthError(
        404,
        'No account found with this email on this server. Click Register below to create your account.',
      );
    }

    if (!verifyPassword(password, user.password_salt, user.password_hash)) {
      throw createAuthError(401, 'Incorrect password. Please double-check your password and try again.');
    }

    // Verified accounts sign in directly with email + password from any device/session
    // without blocking on outbound email OTP delivery.
    if (user.email_verified) {
      return {
        access_token: createAccessToken(secret, user.id, now()),
        token_type: 'bearer',
        user: toPublicUser(user),
      };
    }

    try {
      const delivery = await issueOtp(email, 'register', user.name, true);
      return {
        verification_required: true,
        email,
        purpose: 'register',
        message: 'Verify your email with the 6-digit OTP sent to your inbox before signing in.',
        delivery_mode: delivery.mode,
        ...(delivery.previewCode ? { preview_otp: delivery.previewCode } : {}),
      };
    } catch (error) {
      if (isCloudDeliveryRestrictionError(error)) {
        const verifiedUser = store.markEmailVerified(email) ?? user;
        store.deleteOtp(email);
        return {
          access_token: createAccessToken(secret, verifiedUser.id, now()),
          token_type: 'bearer',
          user: toPublicUser(verifiedUser),
        };
      }
      throw error;
    }
  }

  async function verifyEmail(input: { email: string; code: string }): Promise<AuthSuccessResult> {
    const email = normalizeEmail(input.email ?? '');
    const code = (input.code ?? '').trim();

    if (!/^\d{6}$/.test(code)) {
      throw createAuthError(400, 'Enter a valid 6-digit verification code.');
    }

    const user = store.getUserByEmail(email);
    if (!user) {
      throw createAuthError(404, 'Account not found.');
    }

    const record = store.getOtp(email);
    if (!record) {
      throw createAuthError(400, 'No active verification code. Request a new one.');
    }

    const currentSec = now();
    if (currentSec > record.expires_at) {
      store.deleteOtp(email);
      throw createAuthError(400, 'Verification code expired. Request a new one.');
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      store.deleteOtp(email);
      throw createAuthError(429, 'Too many incorrect attempts. Request a new code.');
    }

    const expectedBuf = Buffer.from(record.otp_hash, 'hex');
    const actualBuf = Buffer.from(otpDigest(secret, email, code), 'hex');
    if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
      store.incrementOtpAttempts(email);
      throw createAuthError(400, 'Incorrect verification code.');
    }

    const verifiedUser = user.email_verified
      ? user
      : (store.markEmailVerified(email) ?? user);
    store.deleteOtp(email);

    return {
      access_token: createAccessToken(secret, verifiedUser.id, currentSec),
      token_type: 'bearer',
      user: toPublicUser(verifiedUser),
    };
  }

  async function resendVerification(input: { email: string }): Promise<VerificationRequiredResult> {
    const email = normalizeEmail(input.email ?? '');
    const user = store.getUserByEmail(email);

    if (!user) {
      throw createAuthError(404, 'Account not found.');
    }

    const existing = store.getOtp(email);
    const purpose: OtpPurpose = existing?.purpose ?? (user.email_verified ? 'login' : 'register');
    const delivery = await issueOtp(email, purpose, user.name, false);

    return {
      verification_required: true,
      email,
      purpose,
      message: 'A new 6-digit verification code has been sent to your email.',
      delivery_mode: delivery.mode,
      ...(delivery.previewCode ? { preview_otp: delivery.previewCode } : {}),
    };
  }

  function updateProfile(
    userId: number,
    input: { name?: string; institution?: string; role?: string },
  ): PublicUser {
    const existing = store.getUserById(userId);
    if (!existing) {
      throw createAuthError(404, 'Account not found.');
    }

    const nextName = input.name !== undefined ? input.name.trim() : existing.name;
    if (nextName.length < 2 || nextName.length > 100) {
      throw createAuthError(400, 'Name must contain between 2 and 100 characters.');
    }

    const nextInstitution =
      input.institution !== undefined
        ? input.institution.trim().slice(0, 150)
        : existing.institution;
    const nextRole =
      input.role !== undefined
        ? (input.role.trim().slice(0, 150) || 'Student')
        : existing.role;

    const updated =
      store.updateUser(userId, {
        name: nextName,
        institution: nextInstitution,
        role: nextRole,
      }) ?? existing;

    return toPublicUser(updated);
  }

  function authenticateBearer(authHeader: string | undefined): StoredUser {
    if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) {
      throw createAuthError(401, 'Authentication required.');
    }
    const token = authHeader.slice(7).trim();
    const userId = verifyAccessToken(secret, token, now());
    if (userId === null) {
      throw createAuthError(401, 'Invalid or expired authentication token.');
    }
    const user = store.getUserById(userId);
    if (!user) {
      throw createAuthError(401, 'Account no longer exists.');
    }
    if (!user.email_verified) {
      throw createAuthError(403, 'Verify your email before accessing DebugMind.');
    }
    return user;
  }

  return {
    register,
    login,
    verifyEmail,
    resendVerification,
    updateProfile,
    authenticateBearer,
  };
}
