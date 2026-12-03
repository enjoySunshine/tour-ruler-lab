# tour-ruler-lab

A tour-map ruler locked at latitude 30.

## Tour ruler

`tour-ruler.js` is a ruler fixed at 30°N. Coordinates are written
`[longitude, latitude]`, distances in kilometers, bearings in degrees
clockwise from north.

The two conversions printed on the ruler are fixed:

- one longitude degree = 96.4863 km
- one latitude degree = 110.8524 km

The ruler keeps the full-precision ellipsoid factors internally and rounds
readings to four decimals via the `round4` export. Longitude differences are
wrapped into `[-180, 180]`, so points on either side of the antimeridian are
measured along the short arc.

```js
import TourRuler, {round4} from './tour-ruler.js';

const ruler = new TourRuler();

ruler.distance([121.5, 30], [121.51, 30.01]); // 1.4696 km, four decimals
ruler.bearing([121.5, 30], [121.51, 30.01]);  // 41.0364
ruler.destination([121.5, 30], 1, 90);        // [121.5104..., 30]
round4(ruler.distance([179.9, 30], [-179.9, 30])); // 19.2973 (short arc)
```

## Development

```
npm test
```
