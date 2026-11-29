const apartmentResource = require('./apartmentResource')
const userResource = require('./userResource')

const wishlistResource = (wishlist) => {
    return {
        id: wishlist._id,
        user: userResource(wishlist.user),
        apartments: apartmentResource(wishlist.apartments),
        createdAt: wishlist.createdAt,
        updatedAt: wishlist.updatedAt
    }
}

module.exports = (wishlists) => {
    if(wishlists){
        return Array.isArray(wishlists)
            ? wishlists.map(wishlist => wishlistResource(wishlist))
            : wishlistResource(wishlists);
    }else{
        return wishlists;
    }
};
