import { isJsonContentType, readJsonBody, sendJson, sendServiceFailure } from "../utils/http.js";
import { isRoomInput, parseAvailabilityRange, parsePositiveId } from "../utils/validation.js";
export class RoomController {
    hotelService;
    constructor(hotelService) {
        this.hotelService = hotelService;
    }
    getAllRooms(res) {
        sendJson(res, 200, this.hotelService.getRooms());
    }
    getById(res, rawId) {
        const id = parsePositiveId(rawId);
        if (id === null) {
            sendJson(res, 400, { error: "roomId must be a positive integer" });
            return;
        }
        const room = this.hotelService.getRoomById(id);
        if (!room) {
            sendJson(res, 404, { error: `room with id ${id} not found` });
            return;
        }
        sendJson(res, 200, room);
    }
    getAvailable(res, checkIn, checkOut) {
        const range = parseAvailabilityRange(checkIn, checkOut);
        if (!range) {
            sendJson(res, 400, { error: "invalid dates" });
            return;
        }
        sendJson(res, 200, this.hotelService.getAvailableRooms(range.checkIn, range.checkOut));
    }
    async create(req, res) {
        if (!isJsonContentType(req)) {
            sendJson(res, 415, { error: "invalid content - must be application/json" });
            return;
        }
        const body = await readJsonBody(req);
        if (!isRoomInput(body)) {
            sendJson(res, 400, { error: "invalid data" });
            return;
        }
        const result = this.hotelService.createRoom(body);
        if (!result.ok) {
            sendServiceFailure(res, result.reason);
            return;
        }
        sendJson(res, 201, { message: "Room created", room: result.value });
    }
    //update
    async update(req, res, rawId) {
        const id = parsePositiveId(rawId);
        if (id === null) {
            sendJson(res, 400, { error: "invalid id" });
            return;
        }
        if (!isJsonContentType(req)) {
            sendJson(res, 415, { error: "invalid content - must be application/json" });
            return;
        }
        const body = await readJsonBody(req);
        if (!isRoomInput(body)) {
            sendJson(res, 400, { error: "invalid data" });
            return;
        }
        const result = this.hotelService.updateRoom(id, body);
        if (!result.ok) {
            sendServiceFailure(res, result.reason);
            return;
        }
        sendJson(res, 200, result.value);
    }
    //delete
    delete(res, rawId) {
        const id = parsePositiveId(rawId);
        if (id === null) {
            sendJson(res, 400, { error: "invalid id" });
            return;
        }
        const result = this.hotelService.deleteRoom(id);
        if (!result.ok) {
            sendServiceFailure(res, result.reason);
            return;
        }
        sendJson(res, 200, { message: "Room deleted", room: result.value });
    }
}
//# sourceMappingURL=RoomController.js.map