/** Angles and the triangle of apparent wind, true wind and the motion of the boat. No imports: the tests load it alone */

const DEG = Math.PI / 180;

/**
 * An angle as 0 to 360°
 *
 * @param d degrees
 */
export function normDeg(d: number): number {
    return ((d % 360) + 360) % 360;
}

/**
 * An angle as -180° (port) to 180° (starboard)
 *
 * @param d degrees
 */
export function signedDeg(d: number): number {
    const a = normDeg(d);
    return a > 180 ? a - 360 : a;
}

/**
 * The true wind from the apparent wind and the motion of the boat
 *
 * @param awaDeg apparent wind angle from the bow
 * @param aws apparent wind speed
 * @param boatSpeed speed of the boat, in the unit of `aws`
 * @param boatCourseDeg where the boat moves to
 * @param headingDeg where the bow points
 */
export function computeTrueFromApparent(
    awaDeg: number,
    aws: number,
    boatSpeed: number,
    boatCourseDeg: number,
    headingDeg: number,
): { twa: number; tws: number; twd: number } {
    const awdCompass = normDeg(headingDeg + awaDeg); // direction wind comes FROM
    const aE = -aws * Math.sin(awdCompass * DEG); // apparent vector going-TO, east
    const aN = -aws * Math.cos(awdCompass * DEG);
    const bE = boatSpeed * Math.sin(boatCourseDeg * DEG);
    const bN = boatSpeed * Math.cos(boatCourseDeg * DEG);
    const tE = aE + bE;
    const tN = aN + bN;
    const tws = Math.sqrt(tE * tE + tN * tN);
    const toCompass = normDeg((Math.atan2(tE, tN) * 180) / Math.PI);
    const twd = normDeg(toCompass + 180); // "comes FROM"
    const twa = signedDeg(twd - headingDeg);
    return { twa, tws, twd };
}

/**
 * The apparent wind from the true wind and the motion of the boat
 *
 * @param twdDeg where the true wind comes from
 * @param tws true wind speed
 * @param boatSpeed speed of the boat, in the unit of `tws`
 * @param boatCourseDeg where the boat moves to
 * @param headingDeg where the bow points
 */
export function computeApparentFromTrue(
    twdDeg: number,
    tws: number,
    boatSpeed: number,
    boatCourseDeg: number,
    headingDeg: number,
): { awa: number; aws: number; awd: number } {
    const tE = -tws * Math.sin(twdDeg * DEG);
    const tN = -tws * Math.cos(twdDeg * DEG);
    const bE = boatSpeed * Math.sin(boatCourseDeg * DEG);
    const bN = boatSpeed * Math.cos(boatCourseDeg * DEG);
    const aE = tE - bE;
    const aN = tN - bN;
    const aws = Math.sqrt(aE * aE + aN * aN);
    const toCompass = normDeg((Math.atan2(aE, aN) * 180) / Math.PI);
    const awd = normDeg(toCompass + 180);
    const awa = signedDeg(awd - headingDeg);
    return { awa, aws, awd };
}
