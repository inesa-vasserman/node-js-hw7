//sendJson
//sendMethodNotAllowed
//isJsonContentType
//readJsonBody
//sendServiceFailureReason
import { Buffer } from "node:buffer";
export const MAX_BODY_BYTES = 1_000_000;
export class PayloadTooLargeError extends Error {
}
export class InvalidJsonError extends Error {
}
export function sendJson(response, statusCode, data) {
    response.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
    });
    response.end(JSON.stringify(data));
}
export function sendMethodNotAllowed(response, methods) {
    response.setHeader("Allow", methods.join(", "));
    sendJson(response, 405, { error: "Method not allowed" });
}
export function isJsonContentType(request) {
    const contentType = request.headers["content-type"];
    return contentType?.split(";")[0]?.trim().toLowerCase() === "application/json";
}
export function readJsonBody(request) {
    return new Promise((resolveBody, rejectBody) => {
        const chunks = [];
        let totalBytes = 0;
        let isTooLarge = false;
        request.on("data", (chunk) => {
            totalBytes += chunk.length;
            if (totalBytes > MAX_BODY_BYTES) {
                isTooLarge = true;
                return;
            }
            chunks.push(chunk);
        });
        request.on("end", () => {
            if (isTooLarge) {
                rejectBody(new PayloadTooLargeError("Request body exceeds 1,000,000 bytes"));
                return;
            }
            try {
                const text = Buffer.concat(chunks).toString("utf8");
                resolveBody(JSON.parse(text));
            }
            catch {
                rejectBody(new InvalidJsonError("Request body must be valid JSON"));
            }
        });
        request.on("error", rejectBody);
    });
}
export function sendServiceFailure(response, reason) {
    const statusCode = reason === "not-found" ? 404 : 409;
    const messages = {
        "not-found": "Requested hotel record was not found",
        conflict: "The request conflicts with existing hotel data",
        referenced: "This record is used by one or more reservations",
        "invalid-transition": "This operation is not allowed for the current status",
    };
    sendJson(response, statusCode, { error: messages[reason] });
}
//# sourceMappingURL=http.js.map