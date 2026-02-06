import jwt, { decode } from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const verifyToken = (req, res, next) => {
    const token = req.headers['authorization']?.split(' ')[1];

    if (!token) {
        return res.status(403).json({ error: 'No token provided' });
    }
    
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) {
            return res.status(401).json({ error: 'Unauthorized - Invalid Token' });
        }
        req.user = decoded;
        next();
    });
};

const authorizeRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Unathorized' });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(406).json({
                error: 'Forbidden - You do not have permission to access this'
            });
        }

        next();
    };
};

export { verifyToken, authorizeRole };