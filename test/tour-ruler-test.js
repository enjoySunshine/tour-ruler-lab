import test from 'node:test';
import assert from 'node:assert/strict';
import TourRuler, {round4, KX, KY} from '../tour-ruler.js';

const ruler = new TourRuler();

// The six points named on the tour map, coordinates written [lon, lat].
const origin = [121.5, 30];
const north = [121.5, 30.01];
const east = [121.51, 30];
const diagonal = [121.51, 30.01];
const dateLineWest = [179.9, 30];
const dateLineEast = [-179.9, 30];

test('ruler is locked at latitude 30 with fixed four-decimal scale', () => {
    assert.equal(TourRuler.latitude, 30);
    assert.deepEqual(TourRuler.scale, {kx: 96.4863, ky: 110.8524});
    assert.equal(KY - KX > 0, true);
    // The printed gap is computed from the four-decimal ruler readings.
    assert.equal(round4(TourRuler.scale.ky - TourRuler.scale.kx), 14.3661);
});

test('north point: 0.01 latitude degree is 1.1085 km, bearing 0', () => {
    assert.equal(round4(ruler.distance(origin, north)), 1.1085);
    assert.equal(round4(0.01 * KY), 1.1085);
    assert.equal(round4(ruler.bearing(origin, north)), 0);
});

test('east point: 0.01 longitude degree is 0.9649 km, shorter than the north leg', () => {
    assert.equal(round4(ruler.distance(origin, east)), 0.9649);
    assert.equal(round4(0.01 * KX), 0.9649);
    assert.equal(round4(ruler.bearing(origin, east)), 90);
    assert.equal(round4(1.1085 - 0.9649), 0.1436);
});

test('diagonal point: 1.4696 km on the map bearing 41.0364', () => {
    const dx = 0.9649;
    const dy = 1.1085;
    // These squares keep all eight decimals from the four-decimal components.
    const round8 = v => Math.round(v * 1e8) / 1e8;
    assert.equal(round8(dx * dx), 0.93103201);
    assert.equal(round8(dy * dy), 1.22877225);
    assert.equal(round8(dx * dx + dy * dy), 2.15980426);
    assert.equal(round4(Math.sqrt(dx * dx + dy * dy)), 1.4696);

    // The map bearing comes from full-precision components.
    assert.equal(round4(ruler.distance(origin, diagonal)), 1.4696);
    assert.equal(round4(ruler.bearing(origin, diagonal)), 41.0364);

    // Recomputing from the four-decimal components shifts the bearing by 0.0017.
    const bearingFromRounded = Math.atan2(dx, dy) * 180 / Math.PI;
    assert.equal(round4(bearingFromRounded), 41.0381);
    assert.equal(round4(bearingFromRounded - ruler.bearing(origin, diagonal)), 0.0017);
});

test('one kilometer east lands on 121.5104, 30.0000', () => {
    const deltaLon = round4(1 / KX);
    assert.equal(deltaLon, 0.0104);
    const [lon, lat] = ruler.destination(origin, 1, 90);
    assert.equal(round4(lon), 121.5104);
    assert.equal(round4(lat), 30);
    assert.deepEqual([round4(origin[0] + deltaLon), round4(origin[1])], [121.5104, 30]);
});

test('one kilometer north lands on 121.5000, 30.0090', () => {
    const deltaLat = round4(1 / KY);
    assert.equal(deltaLat, 0.009);
    const [lon, lat] = ruler.destination(origin, 1, 0);
    assert.equal(round4(lon), 121.5);
    assert.equal(round4(lat), 30.009);
    assert.deepEqual([round4(origin[0]), round4(origin[1] + deltaLat)], [121.5, 30.009]);
});

test('dateline: the ruler measures the short 0.2-degree arc, not the 359.8-degree one', () => {
    // Short arc across 180.
    assert.equal(round4(wrapDiff(dateLineEast[0] - dateLineWest[0])), 0.2);
    assert.equal(round4(ruler.distance(dateLineWest, dateLineEast)), 19.2973);
    assert.equal(round4(0.2 * KX), 19.2973);
    assert.equal(round4(ruler.bearing(dateLineWest, dateLineEast)), 90);

    // The naive 359.8-degree subtraction gives the long arc.
    assert.equal(dateLineWest[0] - dateLineEast[0], 359.8);
    assert.equal(round4(359.8 * KX), 34715.7636);
});

test('reverse legs keep their distance and turn the bearing by 180 degrees', () => {
    assert.equal(round4(ruler.distance(north, origin)), 1.1085);
    assert.equal(round4(ruler.bearing(north, origin)), 180);

    assert.equal(round4(ruler.distance(east, origin)), 0.9649);
    assert.equal(round4(ruler.bearing(east, origin)), -90);

    assert.equal(round4(ruler.distance(diagonal, origin)), 1.4696);
    assert.equal(round4(ruler.bearing(diagonal, origin)), -138.9636);

    assert.equal(41.0364 - (-138.9636), 180);
    assert.equal(90 - (-90), 180);
    assert.equal(0 - 180, -180);
});

test('the four local points only use the two longitude and two latitude steps', () => {
    for (const [lon, lat] of [origin, north, east, diagonal]) {
        assert.ok(lon === 121.5 || lon === 121.51);
        assert.ok(lat === 30 || lat === 30.01);
    }
    assert.deepEqual(dateLineWest, [179.9, 30]);
    assert.deepEqual(dateLineEast, [-179.9, 30]);
});

test('scaled gap: 0.01 degree gap times 100 is 14.36, full degree gap is 14.3661', () => {
    const gapAtHundredth = round4((1.1085 - 0.9649) * 100);
    assert.equal(gapAtHundredth, 14.36);
    assert.equal(round4(14.3661 - 14.36), 0.0061);
});

// Local copy of the ruler's longitude wrapping so the dateline test documents
// the 0.2-degree short arc explicitly.
function wrapDiff(deg) {
    return deg - Math.round(deg / 360) * 360;
}
