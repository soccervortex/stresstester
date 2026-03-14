import * as otplib from "otplib";
import QRCode from "qrcode";

export const generate2FASecret = (email: string) => {
  const secret = otplib.authenticator.generateSecret();
  const otpauth = otplib.authenticator.keyuri(email, "SkinVaults", secret);
  return { secret, otpauth };
};

export const generateQRCode = async (otpauth: string) => {
  return await QRCode.toDataURL(otpauth);
};

export const verify2FAToken = (token: string, secret: string) => {
  return otplib.authenticator.check(token, secret);
};
