import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET || "secret";

export function createToken(user) {
  return jwt.sign({ id: user.id, fullName: user.fullName }, SECRET, {
    expiresIn: "7d",
  });
}

export function verifyToken(token) {
  return jwt.verify(token, SECRET);
}
