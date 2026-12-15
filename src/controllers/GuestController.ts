
import type { HotelService } from "../services/HotelService.js";
import type { IncomingMessage, ServerResponse } from "node:http";

import {
    sendJson,
    sendServiceFailure,
    isJsonContentType,
    readJsonBody
} from "../utils/http.js";

import {
    isGuestInput, isRoomInput,
    parsePositiveId
} from "../utils/validation.js";

export class GuestController {
    constructor(private readonly hotelService: HotelService) {
    }

    getAllGuests(res: ServerResponse): void {
        sendJson(res, 200, this.hotelService.getGuests());
    }


    getById(
        res: ServerResponse,
        rawId: string | null
    ): void {
        const id = parsePositiveId(rawId);

        if (id === null) {
            sendJson(res, 400, {
                error: "Invalid guest ID"
            });
            return;
        }

        const guest = this.hotelService.getGuestById(id);

        if (guest === null) {
            sendJson(res, 404, {
                error: "Guest not found"
            });
            return;
        }

        sendJson(res, 200, guest);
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

        if (!isGuestInput(body)) {
            sendJson(res, 400, {
                error: "invalid data"
            });
            return;
        }

        const result = this.hotelService.createGuest(body);

        if (!result.ok) {
            sendServiceFailure(res, result.reason);
            return;
        }

        sendJson(res, 201, {
            message: "Guest created",
            guest: result.value
        });
    }

    async update(
        req: IncomingMessage,
        res: ServerResponse,
        rawId: string | null,
    ) {
        const id = parsePositiveId(rawId);
        if (id === null) {
            sendJson(res, 400, {error: "invalid id"});
            return;
        }
        if (!isJsonContentType(req)) {
            sendJson(res, 415,
                {error: "invalid content - must be application/json"});
            return;
        }
        const body = await readJsonBody(req);
        if (!isGuestInput(body)) {
            sendJson(res, 400, {error: "invalid data"});
            return;
        }
        const result = this.hotelService.updateGuest(id, body);
        if (!result.ok) {
            sendServiceFailure(res, result.reason);
            return;
        }
        sendJson(res, 200, result.value);
    }

    //delete
    delete( res: ServerResponse, rawId: string | null) {
        const id = parsePositiveId(rawId);
        if (id === null) {
            sendJson(res, 400, {error: "invalid id"});
            return;
        }
        const result = this.hotelService.deleteGuest(id);
        if (!result.ok) {
            sendServiceFailure(res, result.reason);
            return;
        }
        sendJson(res, 200, {message: "Guest deleted",guest: result.value});
    }
}
