/**
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */

// Query params that grant access on their own (share link, emailed/query JWT), so their values never reach a log line.
const SECRET_QUERY_PARAMS = /([?&](?:share|token)=)[^&#]*/gi;

export const redactUrl = (url = ''): string => url.replace(SECRET_QUERY_PARAMS, '$1[redacted]');
