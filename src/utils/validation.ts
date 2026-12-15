
//isRecord
//hasOnlyKeys
//isRoomInput
//isGuestInput
//isReservationInput
//isDateOnly
//isReservationStatusBody
//parseAvailabilityRange checkIn checkOut
//parsePositiveId
import {
    RESERVATION_STATUSES,
    ROOM_TYPES,
    type GuestInput,
    type ReservationInput,
    type ReservationStatus,
    type RoomInput,
} from "../model/hotel.js";

export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !==
        null && !Array.isArray(value);
}

function hasOnlyKeys(
    value: Record<string, unknown>,
    allowedKeys: readonly string[],
): boolean {
    return Object.keys(value).every((key) =>
        allowedKeys.includes(key));
}

export function isRoomInput(value: unknown): value is RoomInput {
    if (!isRecord(value) ||
        !hasOnlyKeys(value, ["number", "type", "capacity", "pricePerNight"])) {
        return false;
    }

    return (
        typeof value.number === "number" &&
        Number.isSafeInteger(value.number) &&
        value.number > 0 &&
        typeof value.type === "string" &&
        (ROOM_TYPES as readonly string[]).includes(value.type) &&
        typeof value.capacity === "number" &&
        Number.isSafeInteger(value.capacity) &&
        value.capacity > 0 &&
        typeof value.pricePerNight === "number" &&
        Number.isFinite(value.pricePerNight) &&
        value.pricePerNight > 0
    );
}

export function isGuestInput(value: unknown): value is GuestInput {
    if (!isRecord(value) ||
        !hasOnlyKeys(value, ["fullName", "email", "phone"])) {
        return false;
    }

    if (
        typeof value.fullName !== "string" ||
        typeof value.email !== "string" ||
        typeof value.phone !== "string"
    ) {
        return false;
    }

    const fullName = value.fullName.trim();
    const email = value.email.trim();
    const phone = value.phone.trim();
    const phoneDigits = phone.replace(/\D/g, "");

    return (
        fullName.length > 0 &&
        email.length <= 254 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
        /^\+?[0-9][0-9 ()-]*$/.test(phone) &&
        phoneDigits.length >= 7 &&
        phoneDigits.length <= 15
    );
}

export function isDateOnly(value: unknown): value is string {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    return (
        Number.isFinite(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}

export function isReservationInput(value: unknown): value is ReservationInput {
    if (
        !isRecord(value) ||
        !hasOnlyKeys(value, [
            "roomId",
            "guestId",
            "guestCount",
            "checkIn",
            "checkOut",
        ])
    ) {
        return false;
    }

    return (
        typeof value.roomId === "number" &&
        Number.isSafeInteger(value.roomId) &&
        value.roomId > 0 &&
        typeof value.guestId === "number" &&
        Number.isSafeInteger(value.guestId) &&
        value.guestId > 0 &&
        typeof value.guestCount === "number" &&
        Number.isSafeInteger(value.guestCount) &&
        value.guestCount > 0 &&
        isDateOnly(value.checkIn) &&
        isDateOnly(value.checkOut) &&
        value.checkOut > value.checkIn
    );
}

export function isReservationStatusBody(
    value: unknown,
): value is { status: ReservationStatus } {
    return (
        isRecord(value) &&
        hasOnlyKeys(value, ["status"]) &&
        typeof value.status === "string" &&
        (RESERVATION_STATUSES as readonly string[]).includes(value.status)
    );
}

export function parseAvailabilityRange(
    checkIn: unknown,
    checkOut: unknown,
): { checkIn: string; checkOut: string } | null {
    if (
        !isDateOnly(checkIn) ||
        !isDateOnly(checkOut) ||
        checkOut <= checkIn
    ) {
        return null;
    }

    return { checkIn, checkOut };
}

export function isAvailabilityRange(
    checkIn: string | null,
    checkOut: string | null,
): boolean {
    return parseAvailabilityRange(checkIn, checkOut) !== null;
}

export function parsePositiveId(value: string | null): number | null {
    if (value === null || !/^[1-9]\d*$/.test(value)) {
        return null;
    }

    const id = Number(value);
    return Number.isSafeInteger(id) ? id : null;
}