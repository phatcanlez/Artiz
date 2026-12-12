/**
 * Backend giả lập cho chế độ demo (VITE_USE_MOCK=true).
 *
 * `mockFetch` có cùng chữ ký với `fetch` và trả về `Response` thật, nên toàn bộ logic trong `api.ts`
 * (xử lý lỗi, 401 → đăng xuất, React Query…) giữ nguyên. Hành vi từng endpoint bám theo Artiz-BE.
 *
 * Dữ liệu lưu trong localStorage (`artiz_demo_db_v1`) của trình duyệt đang dùng.
 * Reset: mở URL bất kỳ kèm `?reset-demo=1`, hoặc gọi `artizDemo.reset()` trong console.
 */
import {
  DEMO_DB_VERSION,
  SHIPPING_FEE,
  createSeedDb,
  invoiceNumberFor,
  slugify,
  toAscii,
  type DemoBlogPost,
  type DemoDb,
  type DemoFeedback,
  type DemoOrder,
  type DemoProduct,
  type DemoReview,
  type DemoUser,
} from "@/mock/demo/seedData";

const STORAGE_KEY = "artiz_demo_db_v1";
const SESSION_KEYS = ["authToken", "authUser", "artiz_cart"];
const UNPAID_STATUSES = ["chờ thanh toán", "pending"];
const CANCELLED_STATUS = "Đã hủy";

// ─── Storage ────────────────────────────────────────────────────────────────

let db: DemoDb | null = null;
let latency: [number, number] = [180, 420];

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

function getDb(): DemoDb {
  if (db) return db;
  const raw = storage()?.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as DemoDb;
      if (parsed?.version === DEMO_DB_VERSION) {
        db = parsed;
        return db;
      }
    } catch {
      // dữ liệu hỏng → seed lại
    }
  }
  db = createSeedDb();
  persist();
  return db;
}

function persist(): void {
  if (!db) return;
  try {
    storage()?.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (e) {
    console.warn("[Artiz demo] Không lưu được dữ liệu demo vào localStorage", e);
  }
}

/** Seed lại dữ liệu demo. `clearSession` xoá luôn phiên đăng nhập + giỏ hàng. */
export function resetDemoData(options: { clearSession?: boolean; now?: Date } = {}): void {
  db = createSeedDb(options.now);
  persist();
  if (options.clearSession) SESSION_KEYS.forEach((k) => storage()?.removeItem(k));
}

/** Dùng cho smoke test: đặt độ trễ giả lập (ms). */
export function setMockLatency(min: number, max = min): void {
  latency = [min, max];
}

export function getDemoData(): DemoDb {
  return getDb();
}

let initialized = false;

/** Gọi 1 lần khi app khởi động (api.ts) — xử lý `?reset-demo` và gắn `window.artizDemo`. */
export function initMockBackend(): void {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  const url = new URL(window.location.href);
  if (url.searchParams.has("reset-demo")) {
    resetDemoData({ clearSession: true });
    url.searchParams.delete("reset-demo");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    console.info("[Artiz demo] Đã reset dữ liệu demo về trạng thái gốc.");
  } else {
    getDb();
  }

  (window as unknown as { artizDemo: unknown }).artizDemo = {
    reset: () => {
      resetDemoData({ clearSession: true });
      window.location.reload();
    },
    data: () => getDb(),
  };
  console.info(
    "[Artiz demo] Chế độ MOCK đang bật — dữ liệu lưu trong trình duyệt này. Reset: thêm ?reset-demo=1 vào URL hoặc gọi artizDemo.reset().",
  );
}

// ─── Response helpers ───────────────────────────────────────────────────────

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
const ok = (data: unknown) => json(200, data);
const created = (data: unknown) => json(201, data);
const noContent = () => new Response(null, { status: 204 });
const fail = (status: number, message: string) => json(status, { message });

// ─── DTO mappers (khớp shape BE) ────────────────────────────────────────────

const nowIso = () => new Date().toISOString();
const nextId = (list: { id: number }[]) => list.reduce((m, x) => Math.max(m, x.id), 0) + 1;
const norm = (s: string | null | undefined) => toAscii(s ?? "").toLowerCase().trim();
const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const isUnpaid = (status: string) => UNPAID_STATUSES.includes(status.trim().toLowerCase());

function reviewStats(productId: number) {
  const visible = getDb().reviews.filter((r) => r.productId === productId && !r.isHidden);
  const averageRating = visible.length ? visible.reduce((s, r) => s + r.rating, 0) / visible.length : 0;
  return { averageRating, reviewCount: visible.length };
}

const productListItemDto = (p: DemoProduct) => ({
  id: p.id,
  name: p.name,
  price: p.price,
  imageUrl: p.imageUrl,
  stock: p.stock,
  ...reviewStats(p.id),
});

const productDto = (p: DemoProduct) => ({
  id: p.id,
  name: p.name,
  description: p.description,
  price: p.price,
  imageUrl: p.imageUrl,
  thumbnailUrls: [...p.thumbnailUrls],
  model3DUrls: [...p.model3DUrls],
  size: p.size,
  material: p.material,
  productPolicy: p.productPolicy,
  productPreservation: p.productPreservation,
  deliveryTax: p.deliveryTax,
  stock: p.stock,
  isActive: p.isActive,
  ...reviewStats(p.id),
});

const reviewDto = (r: DemoReview) => ({
  id: r.id,
  productId: r.productId,
  reviewerName: r.reviewerName,
  reviewerEmail: r.reviewerEmail,
  rating: r.rating,
  comment: r.comment,
  helpfulVotes: r.helpfulVotes,
  createdAt: r.createdAt,
  isHidden: r.isHidden,
});

const blogDto = (b: DemoBlogPost) => ({ ...b });
const feedbackDto = (f: DemoFeedback) => ({ ...f });

const userDto = (u: DemoUser) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone ?? undefined,
  isAdmin: u.isAdmin,
  isActive: u.isActive,
});

const productById = (id: number) => getDb().products.find((p) => p.id === id);

const orderDto = (o: DemoOrder) => ({
  id: o.id,
  orderInvoiceNumber: o.orderInvoiceNumber,
  totalAmount: o.totalAmount,
  status: o.status,
  shippingAddress: o.shippingAddress,
  phone: o.phone,
  createdAt: o.createdAt,
  items: o.items.map((it) => ({
    productId: it.productId,
    productName: productById(it.productId)?.name ?? "",
    quantity: it.quantity,
    price: it.price,
    imageUrl: productById(it.productId)?.imageUrl ?? "",
  })),
});

const adminOrderDto = (o: DemoOrder) => ({
  id: o.id,
  userId: o.userId,
  userName: getDb().users.find((u) => u.id === o.userId)?.name ?? "",
  orderInvoiceNumber: o.orderInvoiceNumber,
  totalAmount: o.totalAmount,
  status: o.status,
  shippingAddress: o.shippingAddress,
  phone: o.phone,
  createdAt: o.createdAt,
  items: o.items.map((it) => ({
    productId: it.productId,
    productName: productById(it.productId)?.name ?? "",
    quantity: it.quantity,
    price: it.price,
  })),
});

const authResponse = (u: DemoUser) => ({ token: `mock.${u.id}`, user: userDto(u) });

const byNewest = <T extends { createdAt: string }>(a: T, b: T) => b.createdAt.localeCompare(a.createdAt);

function uniqueInvoice(): string {
  const used = new Set(getDb().orders.map((o) => o.orderInvoiceNumber));
  let t = Date.now();
  let inv = invoiceNumberFor(t);
  while (used.has(inv)) inv = invoiceNumberFor(++t);
  return inv;
}

function uniqueSlug(base: string, excludeId?: number): string {
  const taken = (s: string) => getDb().blogPosts.some((b) => b.slug === s && b.id !== excludeId);
  const root = slugify(base);
  let slug = root;
  for (let i = 2; taken(slug); i++) slug = `${root}-${i}`;
  return slug;
}

// ─── Router ─────────────────────────────────────────────────────────────────

/* eslint-disable @typescript-eslint/no-explicit-any */
interface Ctx {
  method: string;
  path: string;
  query: URLSearchParams;
  body: any;
  form: FormData | null;
  user: DemoUser | null;
}
type Handler = (ctx: Ctx, m: RegExpMatchArray) => Response | Promise<Response>;
interface Route {
  method: string;
  pattern: RegExp;
  handler: Handler;
}

const routes: Route[] = [];
const on = (method: string, path: string, handler: Handler) =>
  routes.push({ method, pattern: new RegExp(`^${path}$`, "i"), handler });

function requireUser(ctx: Ctx): Response | null {
  return ctx.user ? null : fail(401, "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.");
}
function requireAdmin(ctx: Ctx): Response | null {
  if (!ctx.user) return fail(401, "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.");
  if (!ctx.user.isAdmin) return fail(403, "Bạn không có quyền truy cập chức năng này.");
  return null;
}

// ── Auth ──
on("POST", "/api/auth/login", (ctx) => {
  const { email = "", password = "" } = ctx.body ?? {};
  const user = getDb().users.find((u) => sameEmail(u.email, String(email)));
  if (!user || !user.isActive || user.password !== String(password))
    return fail(401, "Email hoặc mật khẩu không đúng");
  return ok(authResponse(user));
});

on("POST", "/api/auth/register", (ctx) => {
  const { name = "", email = "", password = "", phone } = ctx.body ?? {};
  if (!String(email).trim() || !String(password)) return fail(400, "Email và mật khẩu là bắt buộc");
  const data = getDb();
  if (data.users.some((u) => sameEmail(u.email, String(email)))) return fail(409, "Email đã được sử dụng");
  const user: DemoUser = {
    id: nextId(data.users),
    name: String(name).trim() || String(email).split("@")[0],
    email: String(email).trim(),
    password: String(password),
    phone: phone ? String(phone).trim() : null,
    isAdmin: false,
    isActive: true,
    createdAt: nowIso(),
    updatedAt: null,
  };
  data.users.push(user);
  persist();
  return ok(authResponse(user));
});

on("POST", "/api/auth/forgot-password", () =>
  ok({ message: "Nếu email tồn tại trong hệ thống, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu." }),
);
on("POST", "/api/auth/reset-password", () =>
  fail(400, "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn"),
);

// ── Products (public) ──
on("GET", "/api/products", (ctx) => {
  const term = norm(ctx.query.get("search"));
  const lite = ctx.query.get("lite") === "true";
  const list = getDb()
    .products.filter((p) => p.isActive)
    .filter((p) => !term || norm(p.name).includes(term) || norm(p.description).includes(term))
    .sort(byNewest);
  return ok(list.map(lite ? productListItemDto : productDto));
});

on("GET", "/api/products/(\\d+)/images", (_ctx, m) => {
  const p = productById(Number(m[1]));
  if (!p) return fail(404, "Không tìm thấy sản phẩm");
  return ok({ imageUrl: p.imageUrl, thumbnailUrls: [...p.thumbnailUrls] });
});

on("GET", "/api/products/(\\d+)", (_ctx, m) => {
  const p = productById(Number(m[1]));
  if (!p) return fail(404, "Không tìm thấy sản phẩm");
  return ok(productDto(p));
});

// ── Reviews (public) ──
on("GET", "/api/reviews/product/(\\d+)", (_ctx, m) =>
  ok(
    getDb()
      .reviews.filter((r) => r.productId === Number(m[1]) && !r.isHidden)
      .sort(byNewest)
      .map(reviewDto),
  ),
);

on("GET", "/api/reviews/(\\d+)", (_ctx, m) => {
  const r = getDb().reviews.find((x) => x.id === Number(m[1]));
  return r ? ok(reviewDto(r)) : fail(404, "Không tìm thấy đánh giá");
});

on("POST", "/api/reviews", (ctx) => {
  const b = ctx.body ?? {};
  const rating = Number(b.rating);
  const product = productById(Number(b.productId));
  if (!product || !(rating >= 1 && rating <= 5) || !String(b.reviewerName ?? "").trim())
    return fail(500, "Đã xảy ra lỗi khi tạo đánh giá");
  const data = getDb();
  const review: DemoReview = {
    id: nextId(data.reviews),
    productId: product.id,
    userId: ctx.user?.id ?? null,
    reviewerName: String(b.reviewerName).trim(),
    reviewerEmail: String(b.reviewerEmail ?? "").trim(),
    rating: Math.round(rating),
    comment: String(b.comment ?? "").trim(),
    helpfulVotes: 0,
    createdAt: nowIso(),
    isHidden: false,
    hiddenAt: null,
  };
  data.reviews.push(review);
  persist();
  return created(reviewDto(review));
});

on("POST", "/api/reviews/(\\d+)/helpful", (_ctx, m) => {
  const r = getDb().reviews.find((x) => x.id === Number(m[1]));
  if (!r) return fail(404, "Không tìm thấy đánh giá");
  r.helpfulVotes += 1;
  persist();
  return noContent();
});

// ── Blog (public) ──
on("GET", "/api/blog", () =>
  ok(
    getDb()
      .blogPosts.filter((b) => b.isPublished && !b.isDeleted)
      .sort(byNewest)
      .map(blogDto),
  ),
);
on("GET", "/api/blog/slug/([^/]+)", (_ctx, m) => {
  const b = getDb().blogPosts.find((x) => x.slug === decodeURIComponent(m[1]) && !x.isDeleted && x.isPublished);
  return b ? ok(blogDto(b)) : fail(404, "Không tìm thấy bài viết");
});
on("GET", "/api/blog/(\\d+)", (_ctx, m) => {
  const b = getDb().blogPosts.find((x) => x.id === Number(m[1]) && !x.isDeleted && x.isPublished);
  return b ? ok(blogDto(b)) : fail(404, "Không tìm thấy bài viết");
});

// ── Contact / feedback (public) ──
on("POST", "/api/contact/feedback", (ctx) => {
  const { name = "", email = "", phone, message = "" } = ctx.body ?? {};
  if (!String(name).trim() || !String(email).trim() || !String(message).trim())
    return fail(400, "Vui lòng điền đầy đủ Họ tên, Email và Nội dung.");
  const data = getDb();
  data.feedbacks.push({
    id: nextId(data.feedbacks),
    name: String(name).trim(),
    email: String(email).trim(),
    phone: phone ? String(phone).trim() : null,
    message: String(message).trim(),
    adminReply: null,
    createdAt: nowIso(),
    repliedAt: null,
  });
  persist();
  return ok({ message: "Gửi phản hồi thành công. Chúng tôi sẽ liên hệ sớm." });
});

on("GET", "/api/contact/feedback/my", (ctx) => {
  const denied = requireUser(ctx);
  if (denied) return denied;
  return ok(
    getDb()
      .feedbacks.filter((f) => sameEmail(f.email, ctx.user!.email))
      .sort(byNewest)
      .map(feedbackDto),
  );
});

// ── Orders ──
on("POST", "/api/orders", (ctx) => {
  if (!ctx.user) return fail(401, "Bạn cần đăng nhập để đặt hàng.");
  const b = ctx.body;
  if (!b) return fail(400, "Thiếu dữ liệu đơn hàng. Vui lòng gửi thông tin giao hàng và danh sách sản phẩm.");
  const items: { productId: number; quantity: number; price: number }[] = Array.isArray(b.items) ? b.items : [];
  if (items.length === 0)
    return fail(400, "Giỏ hàng trống. Vui lòng thêm ít nhất một sản phẩm trước khi đặt hàng.");
  if (!String(b.shippingAddress ?? "").trim()) return fail(400, "Địa chỉ giao hàng không được để trống.");
  if (!String(b.phone ?? "").trim()) return fail(400, "Số điện thoại không được để trống.");

  const lines: DemoOrder["items"] = [];
  for (const item of items) {
    const product = productById(Number(item.productId));
    if (!product)
      return fail(400, `Không tìm thấy sản phẩm có ID: ${item.productId}. Vui lòng kiểm tra lại giỏ hàng.`);
    if (!product.isActive) return fail(400, `Sản phẩm "${product.name}" (ID: ${product.id}) hiện không còn bán.`);
    if (product.stock <= 0) return fail(400, `Sản phẩm "${product.name}" (ID: ${product.id}) đã hết hàng.`);
    const qty = Math.max(1, Number(item.quantity) || 1);
    if (qty > product.stock)
      return fail(
        400,
        `Số lượng đặt của "${product.name}" (ID: ${product.id}) vượt quá tồn kho. Tồn kho hiện có: ${product.stock}.`,
      );
    lines.push({ productId: product.id, quantity: qty, price: Number(item.price) > 0 ? Number(item.price) : product.price });
  }

  let address = String(b.shippingAddress);
  if (b.city && String(b.city).trim()) address += ", " + String(b.city).trim();
  if (b.postalCode && String(b.postalCode).trim()) address += ", " + String(b.postalCode).trim();

  const pm = String(b.paymentMethod ?? "").toLowerCase();
  const isCod = pm === "cod" || pm === "cash";
  const data = getDb();
  const order: DemoOrder = {
    id: nextId(data.orders),
    userId: ctx.user.id,
    orderInvoiceNumber: uniqueInvoice(),
    totalAmount: lines.reduce((s, l) => s + l.price * l.quantity, 0) + SHIPPING_FEE,
    status: isCod ? "Chờ xác nhận" : "Chờ thanh toán",
    shippingAddress: address.trim().replace(/^,\s*/, ""),
    phone: String(b.phone).trim(),
    paymentMethod: isCod ? "cod" : "bank",
    paidAt: null,
    createdAt: nowIso(),
    updatedAt: null,
    items: lines,
  };
  // Demo: trừ tồn kho để thấy số lượng thay đổi trên trang sản phẩm / admin
  for (const l of lines) productById(l.productId)!.stock -= l.quantity;
  data.orders.push(order);
  persist();
  return ok({ orderId: order.id, orderInvoiceNumber: order.orderInvoiceNumber, totalAmount: order.totalAmount });
});

on("GET", "/api/orders/my", (ctx) => {
  const denied = requireUser(ctx);
  if (denied) return denied;
  return ok(
    getDb()
      .orders.filter((o) => o.userId === ctx.user!.id)
      .sort(byNewest)
      .map(orderDto),
  );
});

on("GET", "/api/orders/(\\d+)", (ctx, m) => {
  const denied = requireUser(ctx);
  if (denied) return denied;
  const o = getDb().orders.find((x) => x.id === Number(m[1]) && x.userId === ctx.user!.id);
  return o ? ok(orderDto(o)) : fail(404, "Không tìm thấy đơn hàng");
});

// ── Payments (SePay giả lập: chuyển thẳng về trang thành công) ──
const sepaySuccessUrl = (invoice: string) => ({
  checkoutUrl: `/checkout/success?orderId=${encodeURIComponent(invoice)}&payment=success`,
  fields: {} as Record<string, string>,
});

on("POST", "/api/payments/sepay/checkout", (ctx) => {
  const invoice = String(ctx.body?.OrderInvoiceNumber ?? ctx.body?.orderInvoiceNumber ?? "").trim();
  if (!invoice) return fail(400, "Thiếu mã đơn hàng");
  return ok(sepaySuccessUrl(invoice));
});

on("POST", "/api/payments/sepay/checkout/order/(\\d+)", (ctx, m) => {
  const denied = requireUser(ctx);
  if (denied) return denied;
  const o = getDb().orders.find((x) => x.id === Number(m[1]) && x.userId === ctx.user!.id);
  if (!o) return fail(404, "Không tìm thấy đơn hàng");
  if (!isUnpaid(o.status)) return fail(400, "Đơn hàng không ở trạng thái chờ thanh toán.");
  return ok(sepaySuccessUrl(o.orderInvoiceNumber));
});

on("POST", "/api/payments/sepay/mark-paid", (ctx) => {
  const invoice = String(ctx.body?.orderInvoiceNumber ?? "").trim();
  const o = getDb().orders.find((x) => x.orderInvoiceNumber === invoice);
  if (!o) return fail(404, "Không tìm thấy đơn hàng");
  if (!isUnpaid(o.status)) return ok({ message: "Đơn hàng không ở trạng thái chờ thanh toán.", status: o.status });
  o.status = "Chờ xác nhận";
  o.paymentMethod = "bank";
  o.paidAt = nowIso();
  o.updatedAt = nowIso();
  persist();
  return ok({ message: "Đã cập nhật trạng thái đơn hàng.", status: o.status });
});

// ── Admin: dashboard ──
on("GET", "/api/admin/dashboard/summary", (ctx) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const data = getDb();
  const now = new Date();
  const from = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1);
  const counted = data.orders.filter((o) => o.status !== CANCELLED_STATUS);
  const buckets = new Map<string, { year: number; month: number; revenue: number; ordersCount: number }>();
  for (const o of counted) {
    const d = new Date(o.createdAt);
    if (d.getTime() < from) continue;
    const key = `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}`;
    const b = buckets.get(key) ?? { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, revenue: 0, ordersCount: 0 };
    b.revenue += o.totalAmount;
    b.ordersCount += 1;
    buckets.set(key, b);
  }
  return ok({
    totalUsers: data.users.length,
    totalActiveUsers: data.users.filter((u) => u.isActive).length,
    totalProducts: data.products.length,
    totalOrders: data.orders.length,
    totalRevenue: counted.reduce((s, o) => s + o.totalAmount, 0),
    monthlyRevenue: [...buckets.values()].sort((a, b) => a.year - b.year || a.month - b.month),
  });
});

// ── Admin: users ──
on("GET", "/api/admin/users", (ctx) => requireAdmin(ctx) ?? ok(getDb().users.map(userDto)));

on("PUT", "/api/admin/users/(\\d+)/status", (ctx, m) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const u = getDb().users.find((x) => x.id === Number(m[1]));
  if (!u) return fail(404, "Không tìm thấy người dùng");
  u.isActive = !!ctx.body?.isActive;
  u.updatedAt = nowIso();
  persist();
  return noContent();
});

on("PUT", "/api/admin/users/(\\d+)", (ctx, m) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const data = getDb();
  const u = data.users.find((x) => x.id === Number(m[1]));
  if (!u) return fail(404, "Không tìm thấy người dùng");
  const b = ctx.body ?? {};
  if (b.email && data.users.some((x) => x.id !== u.id && sameEmail(x.email, String(b.email))))
    return fail(409, "Email đã được sử dụng");
  if (b.name != null) u.name = String(b.name).trim();
  if (b.email != null) u.email = String(b.email).trim();
  u.phone = b.phone ? String(b.phone).trim() : null;
  if (b.isAdmin != null) u.isAdmin = !!b.isAdmin;
  if (b.isActive != null) u.isActive = !!b.isActive;
  u.updatedAt = nowIso();
  persist();
  return ok(userDto(u));
});

on("DELETE", "/api/admin/users/(\\d+)", (ctx, m) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const u = getDb().users.find((x) => x.id === Number(m[1]));
  if (!u) return fail(404, "Không tìm thấy người dùng");
  u.isActive = false;
  u.updatedAt = nowIso();
  persist();
  return noContent();
});

// ── Admin: products ──
function applyProductBody(p: DemoProduct, b: any) {
  if (b.name != null) p.name = String(b.name).trim();
  if (b.description != null) p.description = String(b.description);
  if (b.price != null) p.price = Number(b.price) || 0;
  if (b.imageUrl != null) p.imageUrl = String(b.imageUrl);
  if (Array.isArray(b.thumbnailUrls)) p.thumbnailUrls = b.thumbnailUrls.map(String);
  if (Array.isArray(b.model3DUrls)) p.model3DUrls = b.model3DUrls.map(String);
  if (b.stock != null) p.stock = Math.max(0, Number(b.stock) || 0);
  p.size = b.size ?? null;
  p.material = b.material ?? null;
  p.productPolicy = b.productPolicy ?? null;
  p.productPreservation = b.productPreservation ?? null;
  p.deliveryTax = b.deliveryTax ?? null;
  if (b.isActive != null) p.isActive = !!b.isActive;
}

on("GET", "/api/admin/products", (ctx) =>
  requireAdmin(ctx) ?? ok([...getDb().products].sort((a, b) => a.id - b.id).map(productDto)),
);

on("POST", "/api/admin/products", (ctx) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const b = ctx.body ?? {};
  if (!String(b.name ?? "").trim()) return fail(400, "Tên sản phẩm là bắt buộc");
  const data = getDb();
  const p: DemoProduct = {
    id: nextId(data.products),
    name: "",
    description: "",
    price: 0,
    imageUrl: "",
    thumbnailUrls: [],
    model3DUrls: [],
    size: null,
    material: null,
    productPolicy: null,
    productPreservation: null,
    deliveryTax: null,
    stock: 0,
    isActive: true,
    createdAt: nowIso(),
    updatedAt: null,
  };
  applyProductBody(p, b);
  data.products.push(p);
  persist();
  return created(productDto(p));
});

on("PUT", "/api/admin/products/(\\d+)", (ctx, m) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const p = productById(Number(m[1]));
  if (!p) return fail(404, "Không tìm thấy sản phẩm");
  applyProductBody(p, ctx.body ?? {});
  p.updatedAt = nowIso();
  persist();
  return ok(productDto(p));
});

on("DELETE", "/api/admin/products/(\\d+)", (ctx, m) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const p = productById(Number(m[1]));
  if (!p) return fail(404, "Không tìm thấy sản phẩm");
  p.isActive = false;
  p.updatedAt = nowIso();
  persist();
  return noContent();
});

// ── Admin: orders ──
on("GET", "/api/admin/orders", (ctx) =>
  requireAdmin(ctx) ?? ok([...getDb().orders].sort(byNewest).map(adminOrderDto)),
);

on("PUT", "/api/admin/orders/(\\d+)/status", (ctx, m) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const o = getDb().orders.find((x) => x.id === Number(m[1]));
  if (!o) return fail(404, "Không tìm thấy đơn hàng");
  if (ctx.body?.status) o.status = String(ctx.body.status);
  o.updatedAt = nowIso();
  persist();
  return noContent();
});

on("PUT", "/api/admin/orders/(\\d+)", (ctx, m) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const o = getDb().orders.find((x) => x.id === Number(m[1]));
  if (!o) return fail(404, "Không tìm thấy đơn hàng");
  const b = ctx.body ?? {};
  if (b.shippingAddress != null) o.shippingAddress = String(b.shippingAddress);
  if (b.phone != null) o.phone = String(b.phone);
  if (b.status != null) o.status = String(b.status);
  o.updatedAt = nowIso();
  persist();
  return noContent();
});

on("DELETE", "/api/admin/orders/(\\d+)", (ctx, m) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const o = getDb().orders.find((x) => x.id === Number(m[1]));
  if (!o) return fail(404, "Không tìm thấy đơn hàng");
  o.status = CANCELLED_STATUS;
  o.updatedAt = nowIso();
  persist();
  return noContent();
});

// ── Admin: payment lookup (giả lập phản hồi SePay) ──
on("GET", "/api/admin/payments/sepay/order/([^/]+)", (ctx, m) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const invoice = decodeURIComponent(m[1]);
  const o = getDb().orders.find((x) => x.orderInvoiceNumber === invoice);
  if (!o) return fail(404, "Không tìm thấy giao dịch cho đơn hàng này");
  const paymentStatus =
    o.paymentMethod === "cod"
      ? o.status === "Thành công"
        ? "COD - ĐÃ THU TIỀN"
        : "COD - THU KHI GIAO HÀNG"
      : o.status === CANCELLED_STATUS
        ? "CANCELLED"
        : o.paidAt
          ? "CAPTURED"
          : "PENDING";
  return ok({
    data: {
      order_invoice_number: o.orderInvoiceNumber,
      order_status: paymentStatus,
      order_amount: o.totalAmount,
      currency: "VND",
      payment_method: o.paymentMethod === "cod" ? "COD" : "BANK_TRANSFER",
      transaction_id: o.paymentMethod === "bank" && o.paidAt ? `FT${o.orderInvoiceNumber.slice(4, 16)}` : null,
      paid_at: o.paidAt,
      created_at: o.createdAt,
    },
  });
});

// ── Admin: reviews ──
on("GET", "/api/admin/reviews", (ctx) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const productId = ctx.query.get("productId");
  const includeHidden = ctx.query.get("includeHidden") !== "false";
  const list = getDb()
    .reviews.filter((r) => !productId || r.productId === Number(productId))
    .filter((r) => includeHidden || !r.isHidden)
    .sort(byNewest)
    .map((r) => ({
      id: r.id,
      productId: r.productId,
      productName: productById(r.productId)?.name ?? "",
      reviewerName: r.reviewerName,
      reviewerEmail: r.reviewerEmail,
      rating: r.rating,
      comment: r.comment,
      isHidden: r.isHidden,
      createdAt: r.createdAt,
    }));
  return ok(list);
});

on("PUT", "/api/admin/reviews/(\\d+)/hidden", (ctx, m) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const r = getDb().reviews.find((x) => x.id === Number(m[1]));
  if (!r) return fail(404, "Không tìm thấy đánh giá");
  r.isHidden = !!ctx.body?.isHidden;
  r.hiddenAt = r.isHidden ? nowIso() : null;
  persist();
  return noContent();
});

on("DELETE", "/api/admin/reviews/(\\d+)", (ctx, m) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const data = getDb();
  const idx = data.reviews.findIndex((x) => x.id === Number(m[1]));
  if (idx < 0) return fail(404, "Không tìm thấy đánh giá");
  data.reviews.splice(idx, 1);
  persist();
  return noContent();
});

// ── Admin: feedback ──
on("GET", "/api/admin/feedback", (ctx) =>
  requireAdmin(ctx) ?? ok([...getDb().feedbacks].sort(byNewest).map(feedbackDto)),
);

on("GET", "/api/admin/feedback/(\\d+)", (ctx, m) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const f = getDb().feedbacks.find((x) => x.id === Number(m[1]));
  return f ? ok(feedbackDto(f)) : fail(404, "Không tìm thấy phản hồi");
});

on("PUT", "/api/admin/feedback/(\\d+)/reply", (ctx, m) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const f = getDb().feedbacks.find((x) => x.id === Number(m[1]));
  if (!f) return fail(404, "Không tìm thấy phản hồi");
  const reply = String(ctx.body?.adminReply ?? "").trim();
  if (!reply) return fail(400, "Nội dung trả lời không được để trống.");
  f.adminReply = reply;
  f.repliedAt = nowIso();
  persist();
  return noContent();
});

// ── Admin: blog ──
function applyBlogBody(post: DemoBlogPost, b: any) {
  post.title = String(b.title ?? post.title).trim();
  post.summary = String(b.summary ?? post.summary);
  post.content = String(b.content ?? post.content);
  post.thumbnailUrl = b.thumbnailUrl ? String(b.thumbnailUrl) : null;
  if (b.isPublished != null) post.isPublished = !!b.isPublished;
  post.slug = uniqueSlug(String(b.slug ?? "").trim() || post.title, post.id);
}

on("GET", "/api/admin/blog", (ctx) =>
  requireAdmin(ctx) ?? ok([...getDb().blogPosts].sort(byNewest).map(blogDto)),
);

on("GET", "/api/admin/blog/(\\d+)", (ctx, m) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const b = getDb().blogPosts.find((x) => x.id === Number(m[1]) && !x.isDeleted);
  return b ? ok(blogDto(b)) : fail(404, "Không tìm thấy bài viết");
});

on("POST", "/api/admin/blog", (ctx) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  if (!String(ctx.body?.title ?? "").trim()) return fail(400, "Tiêu đề là bắt buộc");
  const data = getDb();
  const post: DemoBlogPost = {
    id: nextId(data.blogPosts),
    title: "",
    slug: "",
    summary: "",
    content: "",
    thumbnailUrl: null,
    createdAt: nowIso(),
    updatedAt: null,
    isPublished: true,
    isDeleted: false,
    deletedAt: null,
  };
  applyBlogBody(post, ctx.body);
  data.blogPosts.push(post);
  persist();
  return created(blogDto(post));
});

on("PUT", "/api/admin/blog/(\\d+)", (ctx, m) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const post = getDb().blogPosts.find((x) => x.id === Number(m[1]) && !x.isDeleted);
  if (!post) return fail(404, "Không tìm thấy bài viết");
  applyBlogBody(post, ctx.body ?? {});
  post.updatedAt = nowIso();
  persist();
  return ok(blogDto(post));
});

on("DELETE", "/api/admin/blog/(\\d+)", (ctx, m) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const post = getDb().blogPosts.find((x) => x.id === Number(m[1]) && !x.isDeleted);
  if (!post) return fail(404, "Không tìm thấy bài viết");
  post.isDeleted = true;
  post.deletedAt = nowIso();
  persist();
  return noContent();
});

on("POST", "/api/admin/blog/(\\d+)/restore", (ctx, m) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const post = getDb().blogPosts.find((x) => x.id === Number(m[1]));
  if (!post) return fail(404, "Không tìm thấy bài viết");
  post.isDeleted = false;
  post.deletedAt = null;
  post.updatedAt = nowIso();
  persist();
  return noContent();
});

// ── Upload (chỉ tồn tại trong phiên hiện tại) ──
on("POST", "/api/storage/upload/(image|3d)", (ctx) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const file = ctx.form?.get("file");
  if (!file || typeof file === "string") return fail(400, "Vui lòng chọn file để tải lên.");
  return ok({ url: URL.createObjectURL(file) });
});

// ── Tiện ích tối ưu GLB: trả lại file gốc (demo không chạy gltf-transform) ──
on("POST", "/api/tools/optimate", (ctx) => {
  const denied = requireAdmin(ctx);
  if (denied) return denied;
  const file = ctx.form?.get("file");
  if (!file || typeof file === "string") return fail(400, "Vui lòng chọn file .glb");
  const base = toAscii((file as File).name ?? "model.glb").replace(/[^\w.-]/g, "_").replace(/\.glb$/i, "");
  return new Response(file, {
    status: 200,
    headers: {
      "Content-Type": "model/gltf-binary",
      "Content-Disposition": `attachment; filename="${base}.optimized.glb"`,
      "X-Optimized": "0",
      "X-Original-Bytes": String(file.size),
      "X-Output-Bytes": String(file.size),
    },
  });
});

// ─── Entry point ────────────────────────────────────────────────────────────

export async function mockFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const rawUrl = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const url = new URL(rawUrl, "http://mock.local");
  const method = (init.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
  const headers = new Headers(init.headers ?? (input instanceof Request ? input.headers : undefined));
  const path = url.pathname.replace(/\/+$/, "") || "/";

  let body: unknown = undefined;
  let form: FormData | null = null;
  if (typeof FormData !== "undefined" && init.body instanceof FormData) {
    form = init.body;
  } else if (typeof init.body === "string" && init.body.length > 0) {
    try {
      body = JSON.parse(init.body);
    } catch {
      body = init.body;
    }
  }

  const [min, max] = latency;
  if (max > 0) await new Promise((r) => setTimeout(r, min + Math.random() * (max - min)));

  const token = /^Bearer\s+mock\.(\d+)$/i.exec(headers.get("Authorization") ?? "");
  const tokenUser = token ? getDb().users.find((u) => u.id === Number(token[1])) : undefined;
  const ctx: Ctx = {
    method,
    path,
    query: url.searchParams,
    body,
    form,
    user: tokenUser && tokenUser.isActive ? tokenUser : null,
  };

  for (const route of routes) {
    if (route.method !== method) continue;
    const m = path.match(route.pattern);
    if (!m) continue;
    try {
      return await route.handler(ctx, m);
    } catch (e) {
      console.error(`[Artiz demo] Lỗi khi xử lý ${method} ${path}`, e);
      return fail(500, "Đã xảy ra lỗi hệ thống (demo).");
    }
  }

  console.warn(`[Artiz demo] Endpoint chưa được mock: ${method} ${path}`);
  return fail(404, `Chức năng này chưa hỗ trợ trong bản demo (${method} ${path}).`);
}
