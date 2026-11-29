const Apartment = require('../../models/apartment');
const apartmentResource = require('../../resources/apartmentResource');
const { apartmentRequest } = require('../../requests/adminApartmentRequest');
const { uploadImage } = require('../../helper/file');
const upload = require('../../helper/multer');

const MIN_IMAGES = 3;
const MAX_IMAGES = 10;
const fail = (res, status, message) => res.status(status).json({ success: false, message });

// Multer reports problems as errors; answer with JSON instead of Express's HTML error page.
const receiveImages = (req, res, next) =>
    upload.array('images', MAX_IMAGES)(req, res, (error) => {
        if (!error) return next();
        const message = error.code === 'LIMIT_FILE_SIZE' ? 'Each image must be 1 MB or smaller'
            : error.code === 'LIMIT_UNEXPECTED_FILE' ? `Upload at most ${MAX_IMAGES} images`
            : error.message;
        return fail(res, 400, message);
    });

// The form is sent as multipart: the fields as JSON in `data`, the photos in `images`.
const parse = (req) => {
    let data;
    try {
        data = JSON.parse(req.body?.data);
    } catch {
        return { problem: 'The apartment details are missing or malformed' };
    }
    const { error, value } = apartmentRequest(data);
    return error ? { problem: error.details.map((item) => item.message) } : { value };
};

const save = async (req, res, existing) => {
    const { value, problem } = parse(req);
    if (problem) return fail(res, 400, problem);

    const { keepImages, coordinates, discount, cautionFee, ...fields } = value;
    const kept = existing ? existing.images.filter((url) => keepImages.includes(url)) : [];
    const files = req.files || [];
    const total = kept.length + files.length;

    if (total < MIN_IMAGES || total > MAX_IMAGES) {
        return fail(res, 422, `An apartment needs between ${MIN_IMAGES} and ${MAX_IMAGES} images`);
    }

    // Checked before uploading, so a refused request leaves no stray images behind.
    const duplicate = await Apartment.exists({ name: fields.name, ...(existing && { _id: { $ne: existing._id } }) });
    if (duplicate) return fail(res, 409, 'Another apartment already has this name');

    let uploaded;
    try {
        uploaded = await Promise.all(files.map((file) => uploadImage(file.path, fields.name)));
    } catch {
        return fail(res, 502, 'The images could not be uploaded. Please try again');
    }

    const apartment = existing || new Apartment({ host: req.admin.id });
    apartment.set({
        ...fields,
        cautionFee: String(cautionFee),
        location: { type: 'Point', coordinates },
        discount: discount || undefined,
        images: [...kept, ...uploaded],
    });
    await apartment.save();

    return res.status(200).json({ success: true, apartment: apartmentResource(apartment) });
};

const handle = (action) => async (req, res) => {
    try {
        await action(req, res);
    } catch (error) {
        console.error(error);
        if (error.name === 'CastError') return fail(res, 404, 'Apartment not found');
        return fail(res, 500, 'The apartment could not be saved');
    }
};

const createApartment = handle((req, res) => save(req, res));

const updateApartment = handle(async (req, res) => {
    const apartment = await Apartment.findById(req.params.apartmentId);
    if (!apartment) return fail(res, 404, 'Apartment not found');
    return save(req, res, apartment);
});

// Everything the edit form needs, including the fields guests are not shown.
const editableApartment = handle(async (req, res) => {
    const apartment = await Apartment.findById(req.params.apartmentId).lean();
    if (!apartment) return fail(res, 404, 'Apartment not found');
    const { _id, reviews, host, location, ...fields } = apartment;
    return res.status(200).json({ success: true, apartment: { ...fields, id: _id, coordinates: location?.coordinates } });
});

module.exports = { receiveImages, createApartment, updateApartment, editableApartment };
