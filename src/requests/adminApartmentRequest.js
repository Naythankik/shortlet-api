const Joi = require('joi');

const text = Joi.string().trim();

/** Rules for creating and editing an apartment. They match the fields of the Apartment model. */
const apartmentRequest = (data) => Joi.object({
    name: text.max(150).required(),
    description: text.max(5000).required(),
    address: Joi.object({
        street: text.required(),
        city: text.required(),
        state: text.required(),
        country: text.required(),
        postcode: text.required(),
    }).required(),
    // GeoJSON order: longitude first.
    coordinates: Joi.array().ordered(
        Joi.number().min(-180).max(180).required(),
        Joi.number().min(-90).max(90).required(),
    ).length(2).required(),
    price: Joi.number().positive().required(),
    cautionFee: Joi.number().min(0).required(),
    maxGuests: Joi.number().integer().min(1).required(),
    features: Joi.array().items(text).min(1).required(),
    rules: Joi.array().items(text).min(1).required(),
    tags: Joi.array().items(text).default([]),
    properties: Joi.array().items(Joi.object({
        name: text.required(),
        quantity: Joi.number().integer().min(1).required(),
    })).default([]),
    discount: Joi.object({
        percentage: Joi.number().greater(0).max(100).required(),
        startDate: Joi.date().required(),
        endDate: Joi.date().greater(Joi.ref('startDate')).required(),
    }).allow(null).default(null),
    // Existing photos to keep when editing.
    keepImages: Joi.array().items(Joi.string()).default([]),
}).validate(data, { abortEarly: false });

module.exports = { apartmentRequest };
