const errorHandler = require('../helper/error-handlers');
const User = require('../models/user');

const ROLES = {
    ADMIN: 'admin',
    USER: 'user'
};

// Base authorization middleware
const authorize = async (req, res, next, requiredRole) => {
    try {
        const { role } = req[requiredRole];

        if (role !== requiredRole) {
            return res.status(500).json(errorHandler({
                message: `Access denied. You don't have the required role: ${requiredRole}`
            }));
        }

        next();
    } catch (error) {
        return res.status(500).json(errorHandler({
            message: "Internal server error during authorization",
            statusCode: 500,
            error
        }));
    }
};

// Role-specific middleware
const adminAuthorization = (req, res, next) =>
    authorize(req, res, next, ROLES.ADMIN);

const userAuthorization = (req, res, next) =>
    authorize(req, res, next, ROLES.USER);

const ownerAuthorization = async (req, res, next) => {
    // userAuthentication has already loaded the user's role onto the request.
    if(req.user?.role !== "admin") {
        return res.status(403).json({ message: "You do not have permission to perform this action" });
    }
    next()
}


module.exports = {
    adminAuthorization,
    userAuthorization,
    ownerAuthorization
};
