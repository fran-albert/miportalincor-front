export interface GuestContact {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
}

export const EMPTY_GUEST_CONTACT: GuestContact = {
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
};

export const isGuestContactComplete = (guest: GuestContact): boolean =>
  Boolean(guest.firstName.trim() && guest.lastName.trim() && guest.phone.trim());
