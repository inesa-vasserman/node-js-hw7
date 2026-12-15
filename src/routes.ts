
import type { IncomingMessage, ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import {
    InvalidJsonError,
    PayloadTooLargeError,
    sendJson,
    sendMethodNotAllowed
} from "./utils/http.js";

import type { RoomController } from "./controllers/RoomController.js";
import type { GuestController } from "./controllers/GuestController.js";
import type { ReservationController } from "./controllers/ReservationController.js";

const ALLOWED_METHODS: Record<string, string[]> = {
    "/": ["GET"],
    "/client.js": ["GET"],
    "/styles.css": ["GET"],
    "/api/rooms": ["GET", "POST", "PUT", "DELETE"],
    "/api/rooms/availability": ["GET"],
    "/api/guests": ["GET", "POST", "PUT", "DELETE"],
    "/api/reservations": ["GET", "POST", "PUT", "DELETE", "PATCH"],
    "/api/logs": ["GET"]
};

async function sendStaticFile(
    response: ServerResponse,
    publicDir: string,
    fileName: string,
    contentType: string
): Promise<void> {
    try {
        const content = await readFile(join(publicDir, fileName));

        response.writeHead(200, {
            "Content-Type": contentType,
            "Content-Length": content.length
        });

        response.end(content);
    } catch (error: unknown) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "ENOENT"
        ) {
            response.writeHead(404, {
                "Content-Type": "text/plain; charset=utf-8"
            });

            response.end("Not Found");
            return;
        }

        sendJson(response, 500, {
            error: "Could not read static file"
        });
    }
}

async function handleKnownGetRoute(
    response: ServerResponse,
    url: URL,
    roomController: RoomController,
    guestController: GuestController,
    reservationController: ReservationController,
    publicDir: string
): Promise<void> {
    const { pathname } = url;

    if (pathname === "/") {
        await sendStaticFile(
            response,
            publicDir,
            "index.html",
            "text/html; charset=utf-8"
        );
        return;
    }

    if (pathname === "/client.js") {
        await sendStaticFile(
            response,
            publicDir,
            "client.js",
            "application/javascript; charset=utf-8"
        );
        return;
    }

    if (pathname === "/styles.css") {
        await sendStaticFile(
            response,
            publicDir,
            "styles.css",
            "text/css; charset=utf-8"
        );
        return;
    }

    if (pathname === "/api/rooms") {
        const rawId = url.searchParams.get("roomId");

        if (rawId === null) {
            roomController.getAllRooms(response);
        } else {
            roomController.getById(response, rawId);
        }

        return;
    }

    if (pathname === "/api/rooms/availability") {
        roomController.getAvailable(
            response,
            url.searchParams.get("checkIn"),
            url.searchParams.get("checkOut")
        );
        return;
    }

    if (pathname === "/api/guests") {
        const rawId = url.searchParams.get("guestId");

        if (rawId === null) {
            guestController.getAllGuests(response);
        } else {
            guestController.getById(response, rawId);
        }

        return;
    }

    if (pathname === "/api/reservations") {
        const rawId = url.searchParams.get("reservationId");

        if (rawId === null) {
            reservationController.getAllReservations(response);
        } else {
            reservationController.getById(response, rawId);
        }

        return;
    }

    sendJson(response, 404, {
        error: "Route not found"
    });
}

export function createRequestHandler(
    roomController: RoomController,
    guestController: GuestController,
    reservationController: ReservationController,
    publicDir: string
) {
    return async (
        req: IncomingMessage,
        res: ServerResponse
    ): Promise<void> => {
        const url = new URL(
            req.url ?? "/",
            "http://localhost"
        );

        const method = req.method ?? "GET";
        const { pathname } = url;

        try {
            const allowedMethods = ALLOWED_METHODS[pathname];

            if (!allowedMethods) {
                sendJson(res, 404, {
                    error: `Route not found ${method} ${pathname}`
                });
                return;
            }

            if (!allowedMethods.includes(method)) {
                sendMethodNotAllowed(res, allowedMethods);
                return;
            }

            if (method === "GET") {
                await handleKnownGetRoute(
                    res,
                    url,
                    roomController,
                    guestController,
                    reservationController,
                    publicDir
                );
                return;
            }

            const rawId =
                pathname === "/api/rooms"
                    ? url.searchParams.get("roomId")
                    : pathname === "/api/guests"
                        ? url.searchParams.get("guestId")
                        : url.searchParams.get("reservationId");

            if (pathname === "/api/rooms") {
                if (method === "POST") {
                    await roomController.create(req, res);
                } else if (method === "PUT") {
                    await roomController.update(req, res, rawId);
                } else if (method === "DELETE") {
                    roomController.delete(res, rawId);
                }

                return;
            }

            if (pathname === "/api/guests") {
                if (method === "POST") {
                    await guestController.create(req, res);
                } else if (method === "PUT") {
                    await guestController.update(req, res, rawId);
                } else if (method === "DELETE") {
                    guestController.delete(res, rawId);
                }

                return;
            }

            if (pathname === "/api/reservations") {
                if (method === "POST") {
                    await reservationController.create(req, res);
                } else if (method === "PUT") {
                    await reservationController.update(req, res, rawId);
                } else if (method === "PATCH") {
                    await reservationController.changeStatus(
                        req,
                        res,
                        rawId
                    );
                } else if (method === "DELETE") {
                    reservationController.delete(res, rawId);
                }

                return;
            }

            sendJson(res, 404, {
                error: "Route not found"
            });

        } catch (error) {
            if (res.headersSent) {
                if (!res.writableEnded) {
                    res.end();
                }
                return;
            }

            if (error instanceof PayloadTooLargeError) {
                sendJson(res, 413, {
                    error: error.message
                });
                return;
            }

            if (error instanceof InvalidJsonError) {
                sendJson(res, 400, {
                    error: error.message
                });
                return;
            }

            console.error("Unexpected request error", error);

            sendJson(res, 500, {
                error: "Internal Server Error"
            });
        }
    };
}
