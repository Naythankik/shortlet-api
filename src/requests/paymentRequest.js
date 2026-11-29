const Joi = require("joi");

const createPayment = (data) => {
    return Joi.object({
        description: Joi.string().required(),
        // Still accepted from older clients, but ignored.
        currency: Joi.string().optional(),
        method: Joi.string().valid('card', 'alipay', 'klarna', 'afterpay_clearpay', 'us_bank_account', 'sepa_debit').required()
    }).validate(data, { abortEarly: false });
};

module.exports = {
    createPayment,
};
