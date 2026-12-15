import { isReservationStatusBody, parsePositiveId } from "../utils/validation.js";
import { isJsonContentType, readJsonBody, sendJson, sendServiceFailure } from "../utils/http.js";
export class ReservationController {
    hotelService;
    constructor(hotelService) {
        this.hotelService = hotelService;
    }
    async changeStatus(req, res, rawId) {
        const id = parsePositiveId(rawId);
        if (id == null) {
            sendJson(res, 400, { error: "invalid id" });
            return;
        }
        if (!isJsonContentType(req)) {
            sendJson(res, 415, { error: "invalid json" });
            return;
        }
        const body = await readJsonBody(req);
        if (!isReservationStatusBody(body)) {
            sendJson(res, 400, { error: "invalid status" });
            return;
        }
        const result = this.hotelService.changeReservationStatus(id, body.status);
        if (!result.ok) {
            sendServiceFailure(res, result.reason);
            return;
        }
        sendJson(res, 200, result.value);
    }
}
//# sourceMappingURL=ReservationController.js.map