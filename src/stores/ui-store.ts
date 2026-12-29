import { create } from 'zustand';

/**
 * Global client-only UI state: which overlay is open, and for which record.
 * Overlays live in the business shell so any page can open them.
 */
interface UiState {
  sidebarOpen: boolean;
  commandOpen: boolean;
  bookingId: string | null;
  customerId: string | null;
  newBookingOpen: boolean;
  /** The customer the new booking is for, when already known */
  newBookingFor: { id: string; name: string } | null;
  /** null = closed, 'new' = create, otherwise the service id being edited */
  serviceEditor: string | null;
  setSidebarOpen: (open: boolean) => void;
  setCommandOpen: (open: boolean) => void;
  openBooking: (id: string | null) => void;
  openCustomer: (id: string | null) => void;
  setNewBookingOpen: (open: boolean, customer?: { id: string; name: string } | null) => void;
  openServiceEditor: (id: string | null) => void;
}

export const useUiStore = create<UiState>()((set) => ({
  sidebarOpen: false,
  commandOpen: false,
  bookingId: null,
  customerId: null,
  newBookingOpen: false,
  newBookingFor: null,
  serviceEditor: null,
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setCommandOpen: (commandOpen) => set({ commandOpen }),
  // Opening one sheet closes the other so only one is ever on screen
  openBooking: (bookingId) => set({ bookingId, customerId: null }),
  openCustomer: (customerId) => set({ customerId, bookingId: null }),
  setNewBookingOpen: (newBookingOpen, newBookingFor = null) => set({ newBookingOpen, newBookingFor, bookingId: null, customerId: null }),
  openServiceEditor: (serviceEditor) => set({ serviceEditor }),
}));
