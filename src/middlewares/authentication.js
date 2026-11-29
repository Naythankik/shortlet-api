const { verifyToken, createAccessToken } = require("../helper/token");
const User = require("../models/user");

// middleware/userAuthentication.js
const userAuthentication = async (req, res, next) => {
    try {
        const authHeader   = req.headers.authorization || '';
        const refreshToken = req.cookies?.refreshToken;

        if (!authHeader.startsWith('Bearer ') || !refreshToken) {
            return res.status(401).json({
                success: false,
                message: 'Access denied. No token provided',
            });
        }

        const token = authHeader.split(' ')[1];
        const { user: { email, id }, exp } = await verifyToken(token);

        const user = await User.findOne({ _id: id, email }).select('-password');
        if (!user) {
            return res.status(401).json({ success: false, message: 'User not found or inactive' });
        }

        const now = Date.now() / 1000;
        if (exp && exp < now + 5 * 60) {
            const newToken = await createAccessToken({ user: { email, id } }, '1h');
            res.cookie('token', newToken, {
                httpOnly: true,
                sameSite : process.env.NODE_ENV === 'production' ? 'None' : 'Lax',
                secure   : true,                // only https on Vercel
                maxAge   : 60 * 60 * 1000,
            });
        }

        req.user = { email, id, role: user.role };
        next();
    } catch (err) {
        res.status(401).json({ success: false, error: err.message });
    }
};


const adminAuthentication = async (req, res, next) => {
    const refused = () => res.status(401).json({
        success: false,
        message: "Access denied. Please sign in again"
    });

    try {
        const authHeader = req.headers.authorization || '';

        if (!authHeader.startsWith("Bearer ") || !req.cookies?.adminRefreshToken) {
            return refused();
        }

        const token = authHeader.split(" ")[1];
        // A guest's token has no `admin` entry and is refused below.
        const { admin: claims } = await verifyToken(token);
        if (!claims) {
            return refused();
        }

        const admin = await User.findOne({ _id: claims.id, email: claims.email }).select("-password");

        if (!admin || admin.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Forbidden. Admin access required"
            });
        }

        req.admin = { email: claims.email, id: claims.id, role: admin.role };
        next();
    } catch (err) {
        return refused();
    }
};

module.exports = {
    userAuthentication,
    adminAuthentication
};
