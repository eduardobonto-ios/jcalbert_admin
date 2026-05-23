export interface Tour {
  id: string;
  date: string;
  description: string;
  pricePerPax: number;
  noOfPax: number;
}

export type Agency = 'JC Albert Travel & Tours';

export interface AdditionalGuest {
  id: string;
  name: string;
  age: string;
}

export interface VoucherData {
  id: string;
  agency: Agency;
  bookingDate: string;
  contactNo: string;
  packageName: string;
  leadGuestName: string;
  noOfGuests: number;
  arrivalDate: string;
  arrivalTime: string;
  departureDate: string;
  departureTime: string;
  tours: Tour[];
  reservationFee: number;
  pickupLocation: string;
  remarks: string;
  createdAt: number;
  additionalGuests?: AdditionalGuest[];
}

