/**
 * Apple Books listing for The Probationers.
 *
 * The storefront-less link (no `/us/`) lets Apple redirect each reader to
 * their own country's Apple Books store, the same idea as the regional Amazon
 * routing in `lib/amazon.ts`.
 *
 * Badge usage follows Apple's Apple Books identity guidelines
 * (https://marketing.services.apple/apple-books-identity-guidelines):
 * official, unmodified artwork only; at least 27px tall for the lockup;
 * always linked to the book's Apple Books page; one badge per page; Apple
 * Books first when shown alongside other store badges; and the credit line
 * below shown where the badge is used.
 */
export const APPLE_BOOKS_URL = "https://books.apple.com/book/id6846987915";

export const APPLE_BOOKS_LINK_REL = "noopener noreferrer";

export const APPLE_BOOKS_CREDIT = "Apple Books is a service mark of Apple Inc.";
