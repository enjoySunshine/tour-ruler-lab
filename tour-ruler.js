// WGS84 ellipsoid constants, same model as the generic CheapRuler.
const RE = 6378.137; // equatorial radius, kilometers
const FE = 1 / 298.257223563; // flattening
const E2 = FE * (2 - FE);
const RAD = Math.PI / 180;

// The tour-map ruler is locked at latitude 30. These two conversions are
// fixed on this ruler: one longitude degree and one latitude degree in
// kilometers. Internally the full-precision ellipsoid factors are kept, and
// the four-decimal readings (96.4863 / 110.8524) are their rounded form.
const LAT = 30;

const coslat = Math.cos(LAT * RAD);
const w2 = 1 / (1 - E2 * (1 - coslat * coslat));
const w = Math.sqrt(w2);
const m = RAD * RE;

// Full-precision factors used internally; the fixed ruler readings are their
// four-decimal form exposed through TourRuler.scale.
export const KX = m * w * coslat; // kilometers per degree of longitude
export const KY = m * w * w2 * (1 - E2); // kilometers per degree of latitude

/**
 * Round a ruler reading to the four decimals used on the tour map.
 *
 * @param {number} value
 * @returns {number}
 */
export function round4(value) {
    return Math.round(value * 1e4) / 1e4;
}

/**
 * Normalize a longitude difference in degrees into the [-180, 180] range so
 * that the short arc across the antimeridian is always measured.
 *
 * @param {number} deg
 * @returns {number}
 */
function wrap(deg) {
    return deg - Math.round(deg / 360) * 360;
}

/**
 * The tour-map ruler, locked at latitude 30. Coordinates are always
 * [longitude, latitude]. Distances are in kilometers; bearings in degrees
 * clockwise from north.
 */
export default class TourRuler {
    /**
     * Fixed four-decimal conversions printed on the ruler.
     */
    static get scale() {
        return {
            kx: round4(KX), // 96.4863 km per longitude degree
            ky: round4(KY) // 110.8524 km per latitude degree
        };
    }

    /**
     * The latitude the ruler is locked to.
     */
    static get latitude() {
        return LAT;
    }

    /**
     * Distance between two [longitude, latitude] points in kilometers.
     *
     * @param {readonly [number, number]} a
     * @param {readonly [number, number]} b
     * @returns {number}
     */
    distance(a, b) {
        const dx = wrap(a[0] - b[0]) * KX;
        const dy = (a[1] - b[1]) * KY;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * Bearing from point a to point b in degrees, clockwise from north.
     *
     * @param {readonly [number, number]} a
     * @param {readonly [number, number]} b
     * @returns {number}
     */
    bearing(a, b) {
        const dx = wrap(b[0] - a[0]) * KX;
        const dy = (b[1] - a[1]) * KY;
        return Math.atan2(dx, dy) / RAD;
    }

    /**
     * Point reached by traveling `dist` kilometers from `p` on `bearing`.
     *
     * @param {readonly [number, number]} p
     * @param {number} dist kilometers
     * @param {number} bearing degrees clockwise from north
     * @returns {[number, number]}
     */
    destination(p, dist, bearing) {
        const a = bearing * RAD;
        return this.offset(p, Math.sin(a) * dist, Math.cos(a) * dist);
    }

    /**
     * Point shifted by easting `dx` and northing `dy` in kilometers.
     *
     * @param {readonly [number, number]} p
     * @param {number} dx easting, kilometers
     * @param {number} dy northing, kilometers
     * @returns {[number, number]}
     */
    offset(p, dx, dy) {
        return [
            p[0] + dx / KX,
            p[1] + dy / KY
        ];
    }
}
