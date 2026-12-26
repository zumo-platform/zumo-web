export type ConversationUiStatus = "sin_responder" | "abierto" | "cerrado";

export type ConversationOrderState =
  | "pedido_pendiente"
  | "borrador"
  | "en_ruta"
  | "rechazado"
  | "sin_pedido";

export interface Conversation {
  conversationId: string;
  /** Null for unregistered WhatsApp contacts (not in clientes table yet). */
  customerId: number | null;
  supplierId: number;
  contactId?: string | null;
  channel: string;
  status: string;
  summary?: string | null;
  lastMessageAt?: string | null;
  expiresAt?: string | null;
  createdAt?: string;
  customerName: string;
  customerPhone: string;
  /** Prefer API value; if absent, treat empty `customerName` as unknown. */
  isUnknownCustomer?: boolean;

  /** Derived estado: sin_responder | abierto | cerrado. */
  uiStatus?: ConversationUiStatus;
  /** First seller-open timestamp; null → sin responder. Updated on each open (read cursor). */
  openedAt?: string | null;
  /** Role of the most recent message in the thread. */
  lastMessageRole?: string | null;
  /** Timestamp of the most recent inbound customer message. */
  lastCustomerMessageAt?: string | null;
  /** Assigned seller (from customer.assigned_seller_id); null for unknown/unassigned. */
  assignedSellerId?: number | null;
  assignedSellerName?: string | null;
  /** Derived pedido state for the card pill + filter. */
  orderState?: ConversationOrderState;
  /** Email subject (channel=email only). */
  subject?: string | null;
}

export interface Message {
  messageId: string;
  conversationId: string;
  supplierId: number;
  role: "customer" | "assistant" | "seller" | "system";
  content: string;
  createdAt?: string;
}

export interface OrderLine {
  productName: string;
  quantity: number;
  unit: string;
}

export type OrderStatus =
  | "draft"
  | "pending"
  | "confirmed"
  | "in_progress"
  | "in_route"
  | "delivered"
  | "cancelled";

export interface Order {
  orderId: string;
  supplierId: number;
  customerId: number;
  conversationId?: string | null;
  displayCode?: string | null;
  status: OrderStatus | string;
  lines: OrderLine[] | null;
  /** List API may send this without embedding full `lines`. */
  lineCount?: number;
  deliveryNotes?: string | null;
  deliveryDate?: string | null;
  deliveryDateStatus?: string | null;
  isLateOrder?: boolean;
  createdAt?: string;
  seenAt?: string | null;
  expiresAt?: string | null;
  isExpired?: boolean;
  /** 0–1 from backend when present */
  aiConfidence?: number | string | null;
  /** 0–1 share of lines confidently matched (Rekki coverage). */
  matchCoverage?: number | string | null;
  /** Permanent when AI auto-confirmed with zero seller edits. */
  isTouchless?: boolean;
}

export type EmailSettings = Readonly<{
  enabled: boolean;
  address: string | null;
  replyEnabled: boolean;
}>;

export type SupplierSettings = {
  business: {
    businessName: string;
    businessEmail: string;
    whatsappPhoneE164?: string | null;
    whatsappConnectedAt?: string | null;
    defaultLocale: "es" | "en";
    timezone: string;
  };
  ai: {
    autoCommitEnabled: boolean;
    chatbotEnabled: boolean;
    draftExpirationHours: 24 | 48 | 72 | 168;
    quotesEnabled: boolean;
    quotesAutoSendEnabled: boolean;
  };
  pricing: {
    engineEnabled: boolean;
    defaultCurrency: "USD" | "CRC";
  };
};

export type WhatsappTokenType = "system_user" | "temporary" | "none" | "unknown";

export interface WhatsappConnectPayload {
  code: string;
  wabaId: string;
  phoneNumberId?: string;
}

export interface WhatsappStatusResult {
  connected: boolean;
  tokenValid: boolean;
  tokenType: WhatsappTokenType;
  expiresAt: string | null;
  message: string;
  /** The connected number as Meta displays it. */
  phone?: string | null;
}

export interface SellerMe {
  seller: {
    sellerId: number;
    email: string;
    name: string;
    phone: string | null;
    role: string;
    active: boolean;
  };
  supplier: {
    supplierId: number;
    businessName: string;
    businessEmail: string;
    country?: string;
    timezone?: string;
    whatsappPhoneNumberId: string | null;
    wabaId: string | null;
    partnerSolutionId: string | null;
    onboardingStatus: string;
    onboardingComplete: boolean;
  };
}
