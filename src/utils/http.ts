//sendJson
//sendMethodNotAllowed
//isJsonContentType
//readJsonBody
//sendServiceFailureReason
import { Buffer } from "node:buffer";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { ServiceFailureReason } from "../services/HotelService.js";

export const MAX_BODY_BYTES = 1_000_000;

export class PayloadTooLargeError extends Error {}
export class InvalidJsonError extends Error {}

export function sendJson(
    response: ServerResponse,
    statusCode: number,
    data: unknown,
): void {
    response.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
    });
    response.end(JSON.stringify(data));
}

export function sendMethodNotAllowed(
    response: ServerResponse,
    methods: string[],
): void {
    response.setHeader("Allow", methods.join(", "));
    sendJson(response, 405, { error: "Method not allowed" });
}

export function isJsonContentType(request: IncomingMessage): boolean {
    const contentType = request.headers["content-type"];
    return contentType?.split(";")[0]?.trim().toLowerCase() === "application/json";
}

export function readJsonBody(request: IncomingMessage): Promise<unknown> {
    return new Promise((resolveBody, rejectBody) => {
        const chunks: Buffer[] = [];
        let totalBytes = 0;
        let isTooLarge = false;

        request.on("data", (chunk: Buffer) => {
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
                resolveBody(JSON.parse(text) as unknown);
            } catch {
                rejectBody(new InvalidJsonError("Request body must be valid JSON"));
            }
        });

        request.on("error", rejectBody);
    });
}

export function sendServiceFailure(
    response: ServerResponse,
    reason: ServiceFailureReason,
): void {
    const statusCode = reason === "not-found" ? 404 : 409;
    const messages: Record<ServiceFailureReason, string> = {
        "not-found": "Requested hotel record was not found",
        conflict: "The request conflicts with existing hotel data",
        referenced: "This record is used by one or more reservations",
        "invalid-transition": "This operation is not allowed for the current status",
    };
    sendJson(response, statusCode, { error: messages[reason] });
}
