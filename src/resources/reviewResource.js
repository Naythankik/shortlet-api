const apartmentResource = (review) => {
    return {
        id: review._id,
        rating: review.rating,
        comment: review.comment,
        relevant:  review.relevant?.yes,
        user: review.user,
        createdAt: review.createdAt,
        updatedAt: review.updatedAt
    }
}

module.exports = (reviews) => {
    if(reviews){
        return Array.isArray(reviews)
            ? reviews.map(review => apartmentResource(review))
            : apartmentResource(reviews);
    }else{
        return reviews;
    }
};
