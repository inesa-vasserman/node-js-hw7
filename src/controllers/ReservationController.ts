
import type { HotelService } from "../services/HotelService.js";
import type { IncomingMessage, ServerResponse } from "node:http";

import {
    isReservationInput,
    isReservationStatusBody,
    parsePositiveId
} from "../utils/validation.js";

import {
    isJsonContentType,
    readJsonBody,
    sendJson,
    sendServiceFailure
} from "../utils/http.js";

export class ReservationController {
    constructor(private readonly hotelService: HotelService) {
    }

    getAllReservations(res: ServerResponse): void {
        sendJson(res, 200, this.hotelService.getReservations());
    }

    getById(
        res: ServerResponse,
        rawId: string | null
    ): void {
        const id = parsePositiveId(rawId);

        if (id === null) {
            sendJson(res, 400, {
                error: "Invalid reservation ID"
            });
            return;
        }

        const reservation = this.hotelService.getReservationById(id);

        if (reservation === null) {
            sendJson(res, 404, {
                error: "Reservation not found"
            });
            return;
        }

        sendJson(res, 200, reservation);
    }

    async create(
        req: IncomingMessage,
        res: ServerResponse
    ): Promise<void> {
        if (!isJsonContentType(req)) {
            sendJson(res, 415, {
                error: "invalid content - must be application/json"
            });
            return;
        }

        const body = await readJsonBody(req);

        if (!isReservationInput(body)) {
            sendJson(res, 400, {
                error: "invalid reservation data"
            });
            return;
        }

        const result = this.hotelService.createReservation(body);

        if (!result.ok) {
            sendServiceFailure(res, result.reason);
            return;
        }

        sendJson(res, 201, {
            message: "Reservation created",
            reservation: result.value
        });
    }

    async update(
        req: IncomingMessage,
        res: ServerResponse,
        rawId: string | null
    ): Promise<void> {
        const id = parsePositiveId(rawId);

        if (id === null) {
            sendJson(res, 400, {
                error: "invalid id"
            });
            return;
        }

        if (!isJsonContentType(req)) {
            sendJson(res, 415, {
                error: "invalid content - must be application/json"
            });
            return;
        }

        const body = await readJsonBody(req);

        if (!isReservationInput(body)) {
            sendJson(res, 400, {
                error: "invalid reservation data"
            });
            return;
        }

        const result = this.hotelService.updateReservation(id, body);

        if (!result.ok) {
            sendServiceFailure(res, result.reason);
            return;
        }

        sendJson(res, 200, result.value);
    }

    async changeStatus(
        req: IncomingMessage,
        res: ServerResponse,
        rawId: string | null
    ): Promise<void> {
        const id = parsePositiveId(rawId);

        if (id === null) {
            sendJson(res, 400, {
                error: "invalid id"
            });
            return;
        }

        if (!isJsonContentType(req)) {
            sendJson(res, 415, {
                error: "invalid content - must be application/json"
            });
            return;
        }

        const body = await readJsonBody(req);

        if (!isReservationStatusBody(body)) {
            sendJson(res, 400, {
                error: "invalid status"
            });
            return;
        }

        const result = this.hotelService.changeReservationStatus(
            id,
            body.status
        );

        if (!result.ok) {
            sendServiceFailure(res, result.reason);
            return;
        }

        sendJson(res, 200, result.value);
    }

    delete(
        res: ServerResponse,
        rawId: string | null
    ): void {
        const id = parsePositiveId(rawId);

        if (id === null) {
            sendJson(res, 400, {
                error: "invalid id"
            });
            return;
        }

        const result = this.hotelService.deleteReservation(id);

        if (!result.ok) {
            sendServiceFailure(res, result.reason);
            return;
        }

        sendJson(res, 200, {
            message: "Reservation deleted",
            reservation: result.value
        });
    }
}
