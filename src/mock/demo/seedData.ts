/**
 * Dataset demo cho chế độ mock (VITE_USE_MOCK=true).
 *
 * - Mọi mốc thời gian tính tương đối theo thời điểm seed => biểu đồ 12 tháng luôn kết thúc ở tháng hiện tại.
 * - Đơn hàng sinh bằng PRNG có seed cố định => lần seed nào cũng ra cùng cấu trúc.
 * - Toàn bộ người dùng là nhân vật hư cấu, email @example.com (trừ 2 tài khoản demo @artiz.com).
 */

export const DEMO_DB_VERSION = 1;
export const SHIPPING_FEE = 50_000;

export interface DemoUser {
  id: number;
  name: string;
  email: string;
  /** Chỉ dùng cho demo (mock) — không phải hệ thống thật. */
  password: string;
  phone: string | null;
  isAdmin: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
}

export interface DemoProduct {
  id: number;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  thumbnailUrls: string[];
  model3DUrls: string[];
  size: string | null;
  material: string | null;
  productPolicy: string | null;
  productPreservation: string | null;
  deliveryTax: string | null;
  stock: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
}

export interface DemoOrderItem {
  productId: number;
  quantity: number;
  price: number;
}

export interface DemoOrder {
  id: number;
  userId: number;
  orderInvoiceNumber: string;
  totalAmount: number;
  status: string;
  shippingAddress: string | null;
  phone: string | null;
  paymentMethod: "cod" | "bank";
  paidAt: string | null;
  createdAt: string;
  updatedAt: string | null;
  items: DemoOrderItem[];
}

export interface DemoReview {
  id: number;
  productId: number;
  userId: number | null;
  reviewerName: string;
  reviewerEmail: string;
  rating: number;
  comment: string;
  helpfulVotes: number;
  createdAt: string;
  isHidden: boolean;
  hiddenAt: string | null;
}

export interface DemoBlogPost {
  id: number;
  title: string;
  slug: string;
  summary: string;
  content: string;
  thumbnailUrl: string | null;
  createdAt: string;
  updatedAt: string | null;
  isPublished: boolean;
  isDeleted: boolean;
  deletedAt: string | null;
}

export interface DemoFeedback {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  adminReply: string | null;
  createdAt: string;
  repliedAt: string | null;
}

export interface DemoDb {
  version: number;
  seededAt: string;
  users: DemoUser[];
  products: DemoProduct[];
  orders: DemoOrder[];
  reviews: DemoReview[];
  blogPosts: DemoBlogPost[];
  feedbacks: DemoFeedback[];
}

// ─── Helpers ────────────────────────────────────────────────────────────────

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function toAscii(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

export function slugify(input: string): string {
  const slug = toAscii(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "post";
}

/** Mã đơn giống BE: DH + yyyyMMddHHmmssfff (giờ Việt Nam). */
export function invoiceNumberFor(timestamp: number): string {
  const d = new Date(timestamp + 7 * HOUR);
  const p = (n: number, len = 2) => String(n).padStart(len, "0");
  return (
    "DH" +
    d.getUTCFullYear() +
    p(d.getUTCMonth() + 1) +
    p(d.getUTCDate()) +
    p(d.getUTCHours()) +
    p(d.getUTCMinutes()) +
    p(d.getUTCSeconds()) +
    p(d.getUTCMilliseconds(), 3)
  );
}

const md = (sections: [string, string][]) =>
  sections.map(([heading, body]) => `## ${heading}\n${body}`).join("\n\n");

// ─── Nội dung tĩnh ──────────────────────────────────────────────────────────

const PRODUCT_DELIVERY =
  "Phí vận chuyển đồng giá 50.000₫ toàn quốc. Giao 1–2 ngày nội thành TP.HCM, 2–5 ngày các tỉnh thành khác. Giá sản phẩm đã bao gồm VAT.";

const CUSTOMER_NAMES = [
  "Nguyễn Minh Anh",
  "Trần Gia Huy",
  "Lê Khánh Linh",
  "Phạm Quốc Bảo",
  "Hoàng Thảo Vy",
  "Võ Nhật Nam",
  "Đặng Thu Hà",
  "Bùi Đức Thịnh",
  "Đỗ Mai Phương",
  "Ngô Tuấn Kiệt",
  "Dương Bảo Ngọc",
  "Lý Hoàng Long",
  "Huỳnh Ngọc Trâm",
  "Phan Thanh Tùng",
  "Vũ Hải Yến",
  "Trương Minh Khoa",
  "Đinh Phương Thảo",
  "Lâm Gia Bảo",
  "Mai Anh Thư",
  "Tô Quang Vinh",
  "Hồ Diệu Linh",
  "Châu Thành Đạt",
  "Cao Bích Ngân",
  "Kiều Minh Trí",
  "La Thùy Dương",
  "Tạ Hữu Phước",
  "Nguyễn Hoài An",
  "Trần Ngọc Hân",
  "Lê Hoàng Phúc",
  "Phạm Yến Nhi",
  "Võ Đăng Khôi",
  "Đoàn Khả Vy",
  "Quách Tuấn Anh",
];

/** ID user (3..35) bị khoá — để demo quản lý người dùng. */
const INACTIVE_USER_IDS = new Set([10, 21, 28]);
/** Khách quen — được chọn nhiều hơn khi sinh đơn. */
const LOYAL_USER_IDS = new Set([3, 4, 5, 6, 7, 8, 9, 11, 12]);

const ADDRESSES = [
  "12 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
  "88 Trần Phú, Phường Mộ Lao, Quận Hà Đông, Hà Nội",
  "45 Võ Nguyên Giáp, Phường Phước Mỹ, Quận Sơn Trà, Đà Nẵng",
  "20 Lê Lợi, Phường Vĩnh Ninh, TP. Huế",
  "11 Hai Bà Trưng, Phường Tân An, Quận Ninh Kiều, Cần Thơ",
  "99 Hùng Vương, Phường Lộc Thọ, TP. Nha Trang, Khánh Hòa",
  "152 Điện Biên Phủ, Phường 15, Quận Bình Thạnh, TP. Hồ Chí Minh",
  "36 Hàng Bài, Phường Hàng Bài, Quận Hoàn Kiếm, Hà Nội",
  "7 Nguyễn Văn Linh, Phường Tân Phong, Quận 7, TP. Hồ Chí Minh",
  "210 Cầu Giấy, Phường Quan Hoa, Quận Cầu Giấy, Hà Nội",
  "64 Bạch Đằng, Phường Hải Châu 1, Quận Hải Châu, Đà Nẵng",
  "18 Phan Đình Phùng, Phường 1, TP. Đà Lạt, Lâm Đồng",
  "305 Lê Văn Sỹ, Phường 13, Quận 3, TP. Hồ Chí Minh",
  "72 Lạch Tray, Phường Lạch Tray, Quận Ngô Quyền, Hải Phòng",
  "9 Trần Hưng Đạo, Phường Thắng Tam, TP. Vũng Tàu, Bà Rịa - Vũng Tàu",
  "140 Nguyễn Thị Minh Khai, Phường Đa Kao, Quận 1, TP. Hồ Chí Minh",
  "55 Xuân Thủy, Phường Dịch Vọng Hậu, Quận Cầu Giấy, Hà Nội",
  "23 Lê Duẩn, Phường Bến Thành, TP. Thủ Đức, TP. Hồ Chí Minh",
  "81 Quang Trung, Phường 10, Quận Gò Vấp, TP. Hồ Chí Minh",
  "16 Nguyễn Trãi, Phường Thượng Đình, Quận Thanh Xuân, Hà Nội",
  "42 Trần Phú, Phường Cái Khế, Quận Ninh Kiều, Cần Thơ",
  "130 Nguyễn Văn Cừ, Phường An Hòa, TP. Biên Hòa, Đồng Nai",
  "27 Lý Thường Kiệt, Phường Quang Trung, TP. Quy Nhơn, Bình Định",
  "68 Pasteur, Phường Võ Thị Sáu, Quận 3, TP. Hồ Chí Minh",
];

const PRODUCT_SEEDS: Omit<DemoProduct, "createdAt" | "updatedAt">[] = [
  {
    id: 1,
    name: "AirPods Case",
    description:
      "AirPods Case là thiết kế đầu tay của Artiz: lớp vỏ bọc với hoạ tiết ngọn lửa tribal ôm trọn thân hộp tai nghe, được in 3D từ resin cao cấp và hoàn thiện thủ công bằng lớp sơn bạc satin. Mỗi chiếc đều gắn chip NFC chứa Digital ID riêng — chạm điện thoại để xác thực và đọc câu chuyện của chính món đồ bạn đang cầm.",
    price: 1_290_000,
    imageUrl: "/images/HK4.jpg",
    thumbnailUrls: ["/images/HK_1.jpg", "/images/hk3.jpg", "/images/airpodAtNfc.png"],
    model3DUrls: ["/3d/airpod.glb"],
    size: "Tương thích AirPods Pro / AirPods Pro 2 (Lightning & USB-C)",
    material: "Resin in 3D cao cấp, sơn bạc satin hoàn thiện thủ công, chip NFC tích hợp",
    productPolicy:
      "Bảo hành 12 tháng cho lỗi in và lớp hoàn thiện. Đổi trả trong 7 ngày nếu sản phẩm lỗi từ nhà sản xuất.",
    productPreservation:
      "Tránh nắng gắt và nhiệt độ cao kéo dài, hạn chế tiếp xúc nước, lau bằng khăn mềm khô. Không dùng dung môi hay chất tẩy rửa mạnh.",
    deliveryTax: PRODUCT_DELIVERY,
    stock: 18,
    isActive: true,
  },
  {
    id: 2,
    name: "Lighter",
    description:
      "Lighter là vỏ bọc bật lửa mang ngôn ngữ thiết kế chrome-tribal của Artiz, ôm khít bật lửa cỡ tiêu chuẩn và đi kèm móc carabiner để treo cùng thắt lưng hay túi xách. Tỉ lệ và độ sâu chi tiết được tinh chỉnh để cầm chắc tay mà vẫn nổi bật — một món phụ kiện kể câu chuyện cá tính của riêng bạn. Đóng hộp quà màu đen, sẵn sàng để tặng.",
    price: 990_000,
    imageUrl: "/images/lighter.png",
    thumbnailUrls: [],
    model3DUrls: ["/3d/lighter.glb"],
    size: "Vừa bật lửa cỡ tiêu chuẩn · kèm móc carabiner",
    material: "Resin in 3D, sơn bạc nhám, móc khoá hợp kim",
    productPolicy:
      "Bảo hành 6 tháng cho lỗi in và lớp hoàn thiện. Đổi trả trong 7 ngày nếu sản phẩm lỗi từ nhà sản xuất.",
    productPreservation:
      "Tránh nước và va đập mạnh, không để gần nguồn nhiệt cao trong thời gian dài. Kiểm tra móc khoá định kỳ.",
    deliveryTax: PRODUCT_DELIVERY,
    stock: 24,
    isActive: true,
  },
  {
    id: 3,
    name: "Smart Key",
    description:
      "Smart Key là vỏ bọc chìa khoá thông minh với hoạ tiết rỗng đặc trưng của Artiz, bảo vệ chìa khoá khỏi trầy xước mà vẫn giữ nguyên cảm giác bấm nút. Đi kèm móc khoá xoay 360° và chip NFC Digital ID — chạm để mở hồ sơ sản phẩm và xác thực phiên bản độc bản của bạn.",
    price: 1_090_000,
    imageUrl: "/images/2.jpg",
    thumbnailUrls: [],
    model3DUrls: ["/3d/smartkey.glb"],
    size: "Tương thích nhiều dòng smart key phổ biến (nhắn Artiz để kiểm tra mẫu xe)",
    material: "Resin in 3D, sơn bạc nhám, móc xoay hợp kim, chip NFC tích hợp",
    productPolicy:
      "Bảo hành 6 tháng cho lỗi in và lớp hoàn thiện. Đổi trả trong 7 ngày nếu sản phẩm lỗi hoặc không vừa mẫu chìa khoá đã xác nhận.",
    productPreservation:
      "Tránh nước và va đập mạnh, tránh tầm tay trẻ em. Lau bằng khăn mềm khô.",
    deliveryTax: PRODUCT_DELIVERY,
    stock: 9,
    isActive: true,
  },
];

interface ReviewSeed {
  rating: number;
  comment: string;
  helpful: number;
  /** Review rác / lạc đề — để demo kiểm duyệt, gửi bởi khách vãng lai. */
  hidden?: { name: string; email: string };
}

const REVIEW_SEEDS: Record<number, ReviewSeed[]> = {
  1: [
    { rating: 5, helpful: 14, comment: "Cầm ngoài đời đẹp hơn ảnh nhiều. Lớp sơn bạc nhám nhìn rất sang, ôm khít hộp AirPods Pro 2, không bị lỏng." },
    { rating: 5, helpful: 11, comment: "Đóng gói hộp đen rất xịn, có cả sticker. Chạm NFC lên điện thoại là hiện Digital ID luôn, thấy món đồ có câu chuyện riêng thật." },
    { rating: 5, helpful: 8, comment: "Mua tặng bạn trai, bạn ấy thích lắm. Hoạ tiết lửa nhìn cá tính mà không bị rối mắt." },
    { rating: 4, helpful: 5, comment: "Sản phẩm đẹp, chắc chắn. Trừ 1 sao vì mình chờ gần 5 ngày mới nhận ở Hà Nội." },
    { rating: 5, helpful: 9, comment: "Dùng hơn 2 tháng, làm rơi vài lần mà vỏ vẫn không sứt mẻ, lớp sơn chưa tróc chút nào." },
    { rating: 5, helpful: 4, comment: "Hàng in 3D mà bề mặt mịn hơn mình nghĩ, các đường cong rất sắc nét." },
    { rating: 4, helpful: 6, comment: "Đẹp, độc. Mong shop ra thêm bản màu đen nhám để phối đồ tối màu." },
    { rating: 5, helpful: 7, comment: "Đi đâu cũng có người hỏi mua ở đâu. Đúng chất “mỗi món đồ kể một câu chuyện”." },
    {
      rating: 5,
      helpful: 0,
      comment: "Inbox ngay để mua tai nghe giá sỉ, freeship toàn quốc!!! Liên hệ Zalo để nhận mã giảm giá.",
      hidden: { name: "Shop Tai Nghe Giá Sỉ", email: "promo.taingh@example.com" },
    },
  ],
  2: [
    { rating: 5, helpful: 9, comment: "Vỏ ôm bật lửa rất khít, móc carabiner chắc chắn. Treo ở thắt lưng nhìn cực ngầu." },
    { rating: 5, helpful: 6, comment: "Hộp quà đẹp, mua làm quà sinh nhật cho anh trai, cả nhà ai cũng khen." },
    { rating: 4, helpful: 3, comment: "Thiết kế đẹp, hoàn thiện tốt. Hy vọng sắp tới có thêm phiên bản màu đen." },
    { rating: 5, helpful: 5, comment: "Chi tiết tribal sắc nét, cầm lên thấy chắc tay chứ không ọp ẹp." },
    { rating: 3, helpful: 4, comment: "Đẹp nhưng hơi nặng so với mình nghĩ, bỏ túi quần hơi cộm. Treo ngoài thì ổn." },
    { rating: 5, helpful: 2, comment: "Đặt hôm trước hôm sau đã nhận ở TP.HCM. Shop tư vấn nhiệt tình." },
  ],
  3: [
    { rating: 5, helpful: 10, comment: "Vừa khít chìa khoá xe của mình, bấm nút vẫn nhạy. Hoạ tiết rỗng nhìn rất cá tính." },
    { rating: 5, helpful: 7, comment: "Móc xoay 360° tiện, chìa khoá không còn bị trầy. Chạm NFC xem được thông tin phiên bản, hay ghê." },
    { rating: 5, helpful: 5, comment: "Mình nhắn shop gửi mẫu xe để kiểm tra trước, được tư vấn rất kỹ. Nhận hàng đúng như mô tả." },
    { rating: 4, helpful: 3, comment: "Đẹp và chắc. Giá hơi cao một chút nhưng xứng đáng với độ hoàn thiện." },
    { rating: 5, helpful: 6, comment: "Mua combo với AirPods Case cho đồng bộ, nhìn như một bộ sưu tập luôn." },
    {
      rating: 5,
      helpful: 0,
      comment: "Ai pass lại vé concert cuối tuần này không ạ? Ib mình nha.",
      hidden: { name: "Minh Quân", email: "minhquan.pass@example.com" },
    },
  ],
};

/** Khách vãng lai dự phòng khi không đủ người mua để gán review. */
const GUEST_REVIEWERS = [
  { name: "Hà My", email: "hamy.guest@example.com" },
  { name: "Quốc Thái", email: "quocthai.guest@example.com" },
  { name: "Ngọc Diệp", email: "ngocdiep.guest@example.com" },
];

// ─── Seed ───────────────────────────────────────────────────────────────────

export function createSeedDb(nowDate: Date = new Date()): DemoDb {
  const now = nowDate.getTime();
  const rng = mulberry32(20261213);
  const randInt = (min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
  const iso = (t: number) => new Date(t).toISOString();
  const monthStart = (offset: number) => {
    const d = new Date(now);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - offset, 1);
  };

  // Mốc ra mắt sản phẩm: AirPods Case (đầu tiên) → Lighter → Smart Key (mới nhất)
  const launchAt: Record<number, number> = {
    1: monthStart(11) - 12 * DAY,
    2: monthStart(7) + 3 * DAY + 10 * HOUR,
    3: monthStart(3) + 5 * DAY + 10 * HOUR,
  };

  const products: DemoProduct[] = PRODUCT_SEEDS.map((p) => ({
    ...p,
    thumbnailUrls: [...p.thumbnailUrls],
    model3DUrls: [...p.model3DUrls],
    createdAt: iso(launchAt[p.id]),
    updatedAt: null,
  }));
  const priceOf = (productId: number) => products.find((p) => p.id === productId)!.price;

  // ── Users ──
  const users: DemoUser[] = [
    {
      id: 1,
      name: "Admin Artiz",
      email: "admin@artiz.com",
      password: "1",
      phone: "0909123456",
      isAdmin: true,
      isActive: true,
      createdAt: iso(launchAt[1] - 30 * DAY),
      updatedAt: null,
    },
    {
      id: 2,
      name: "Nguyễn Thanh Tâm",
      email: "khachhang@artiz.com",
      password: "1",
      phone: "0901234567",
      isAdmin: false,
      isActive: true,
      createdAt: iso(now - 78 * DAY),
      updatedAt: null,
    },
  ];
  const addressOf: Record<number, string> = {
    2: "45 Lê Thánh Tôn, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
  };
  CUSTOMER_NAMES.forEach((name, i) => {
    const id = i + 3;
    const parts = toAscii(name).toLowerCase().split(/\s+/);
    users.push({
      id,
      name,
      email: `${parts.slice(1).join("")}.${parts[0]}@example.com`,
      password: "1",
      phone: `09${randInt(10_000_000, 99_999_999)}`,
      isAdmin: false,
      isActive: !INACTIVE_USER_IDS.has(id),
      createdAt: "", // gán sau khi có đơn hàng
      updatedAt: null,
    });
    addressOf[id] = ADDRESSES[(id * 7) % ADDRESSES.length];
  });
  const customers = users.filter((u) => u.id >= 3);

  const pickCustomer = (t: number): DemoUser => {
    for (;;) {
      const total = customers.reduce((s, u) => s + (LOYAL_USER_IDS.has(u.id) ? 3 : 1), 0);
      let r = rng() * total;
      let chosen = customers[0];
      for (const u of customers) {
        r -= LOYAL_USER_IDS.has(u.id) ? 3 : 1;
        if (r <= 0) {
          chosen = u;
          break;
        }
      }
      // User đã bị khoá chỉ có đơn cũ (> 90 ngày)
      if (!chosen.isActive && now - t < 90 * DAY) continue;
      return chosen;
    }
  };

  const pickProduct = (t: number, exclude?: number): number | null => {
    const avail = products.filter((p) => launchAt[p.id] <= t && p.id !== exclude);
    if (avail.length === 0) return null;
    const weights = avail.map((p) => (p.id === 1 ? 2 : 1));
    let r = rng() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < avail.length; i++) {
      r -= weights[i];
      if (r <= 0) return avail[i].id;
    }
    return avail[avail.length - 1].id;
  };

  // ── Orders ──
  // Số đơn ngẫu nhiên theo tháng (11 tháng trước → tháng này). Cộng thêm 4 đơn của khách demo = 80 đơn.
  const RANDOM_MONTHLY = [2, 3, 3, 4, 5, 6, 7, 7, 8, 10, 11, 10];
  const times: number[] = [];
  RANDOM_MONTHLY.forEach((count, idx) => {
    const offset = 11 - idx;
    const start = monthStart(offset);
    const end = offset === 0 ? now - 3 * HOUR : monthStart(offset - 1) - HOUR;
    for (let i = 0; i < count; i++) {
      const d = new Date(start + rng() * Math.max(HOUR, end - start));
      // Giờ đặt hàng 08:00–22:59 giờ VN (UTC 01–15)
      d.setUTCHours(randInt(1, 15), randInt(0, 59), randInt(0, 59), randInt(0, 999));
      let t = d.getTime();
      if (t > now - 2 * HOUR) t = now - 2 * HOUR - rng() * 6 * HOUR;
      times.push(t);
    }
  });
  times.sort((a, b) => a - b);
  // 2 đơn mới nhất rơi vào hôm nay để admin có đơn "Chờ xác nhận" để duyệt khi demo
  times[times.length - 1] = now - 5 * HOUR - 12 * 60_000 - 347;
  times[times.length - 2] = now - 14 * HOUR - 41 * 60_000 - 812;
  times.sort((a, b) => a - b);

  type DraftOrder = Omit<DemoOrder, "id" | "orderInvoiceNumber" | "totalAmount" | "createdAt"> & { t: number };
  const drafts: DraftOrder[] = [];
  const CANCELLED_INDEXES = new Set([20, 33, 50, 60]);

  times.forEach((t, index) => {
    const user = pickCustomer(t);
    const first = pickProduct(t)!;
    const items: DemoOrderItem[] = [{ productId: first, quantity: rng() < 0.06 ? 2 : 1, price: priceOf(first) }];
    if (rng() < 0.16) {
      const second = pickProduct(t, first);
      if (second) items.push({ productId: second, quantity: 1, price: priceOf(second) });
    }

    const paymentMethod: "cod" | "bank" = rng() < 0.55 ? "cod" : "bank";
    const ageDays = (now - t) / DAY;
    let status: string;
    if (ageDays > 10) {
      status = CANCELLED_INDEXES.has(index) ? "Đã hủy" : "Thành công";
    } else if (ageDays <= 1) {
      status = "Chờ xác nhận";
    } else if (ageDays <= 3) {
      status = "Đã xác nhận và đang chuẩn bị";
    } else if (ageDays <= 7) {
      status = "Đang giao hàng";
    } else {
      status = "Thành công";
    }

    const paidAt =
      paymentMethod === "bank" && status !== "Chờ thanh toán" && status !== "Đã hủy"
        ? iso(t + randInt(2, 12) * 60_000)
        : null;

    drafts.push({
      t,
      userId: user.id,
      status,
      shippingAddress: addressOf[user.id],
      phone: user.phone,
      paymentMethod,
      paidAt,
      updatedAt: null,
      items,
    });
  });

  // 4 đơn của khách demo — đủ các trạng thái để demo trang Tài khoản
  const demoUser = users[1];
  /** Ngày cách đây `daysAgo` ngày, lúc hh:mm giờ VN. */
  const daysAgoAt = (daysAgo: number, vnHour: number, minute: number, ms: number) => {
    const d = new Date(now - daysAgo * DAY);
    d.setUTCHours(vnHour - 7, minute, 17, ms);
    return d.getTime();
  };
  const demoOrders: { t: number; status: string; method: "cod" | "bank"; items: [number, number][] }[] = [
    { t: daysAgoAt(70, 20, 15, 128), status: "Thành công", method: "cod", items: [[1, 1]] },
    { t: daysAgoAt(4, 10, 42, 503), status: "Đang giao hàng", method: "bank", items: [[2, 1], [3, 1]] },
    { t: daysAgoAt(2, 14, 6, 771), status: "Đã xác nhận và đang chuẩn bị", method: "cod", items: [[3, 1]] },
    { t: now - 3 * HOUR - 23 * 60_000 - 219, status: "Chờ thanh toán", method: "bank", items: [[1, 1]] },
  ];
  for (const o of demoOrders) {
    drafts.push({
      t: o.t,
      userId: demoUser.id,
      status: o.status,
      shippingAddress: addressOf[demoUser.id],
      phone: demoUser.phone,
      paymentMethod: o.method,
      paidAt: o.method === "bank" && o.status !== "Chờ thanh toán" ? iso(o.t + 5 * 60_000) : null,
      updatedAt: null,
      items: o.items.map(([productId, quantity]) => ({ productId, quantity, price: priceOf(productId) })),
    });
  }

  drafts.sort((a, b) => a.t - b.t);
  const usedInvoices = new Set<string>();
  const orders: DemoOrder[] = drafts.map((d, i) => {
    let invoice = invoiceNumberFor(d.t);
    while (usedInvoices.has(invoice)) invoice = invoiceNumberFor(d.t + usedInvoices.size + 1);
    usedInvoices.add(invoice);
    const { t, ...rest } = d;
    return {
      ...rest,
      id: i + 1,
      orderInvoiceNumber: invoice,
      totalAmount: d.items.reduce((s, it) => s + it.price * it.quantity, 0) + SHIPPING_FEE,
      createdAt: iso(t),
    };
  });

  // Ngày đăng ký của khách = trước đơn đầu tiên vài ngày; khách chưa mua thì rải trong năm
  for (const u of customers) {
    const firstOrder = orders.find((o) => o.userId === u.id);
    const t = firstOrder
      ? new Date(firstOrder.createdAt).getTime() - randInt(1, 25) * DAY - randInt(1, 20) * HOUR
      : now - randInt(5, 300) * DAY - randInt(1, 20) * HOUR;
    u.createdAt = iso(Math.max(t, launchAt[1] - 5 * DAY));
  }

  // ── Reviews: gán cho người đã mua thành công sản phẩm đó ──
  const reviews: DemoReview[] = [];
  let reviewId = 1;
  for (const product of products) {
    const buyers: { user: DemoUser; orderTime: number }[] = [];
    for (const o of orders) {
      if (o.status !== "Thành công" || o.userId === demoUser.id) continue;
      if (!o.items.some((it) => it.productId === product.id)) continue;
      const user = users.find((u) => u.id === o.userId)!;
      if (!user.isActive || buyers.some((b) => b.user.id === user.id)) continue;
      buyers.push({ user, orderTime: new Date(o.createdAt).getTime() });
    }
    // Ưu tiên người mua gần đây để review không quá cũ
    buyers.reverse();

    let buyerIdx = 0;
    let guestIdx = 0;
    REVIEW_SEEDS[product.id].forEach((seed, k) => {
      let userId: number | null = null;
      let name: string;
      let email: string;
      let createdAt: number;
      if (seed.hidden) {
        name = seed.hidden.name;
        email = seed.hidden.email;
        createdAt = now - randInt(2, 20) * DAY - randInt(1, 20) * HOUR;
      } else if (buyerIdx < buyers.length) {
        const b = buyers[buyerIdx++];
        userId = b.user.id;
        name = b.user.name;
        email = b.user.email;
        createdAt = b.orderTime + (3 + (k % 5)) * DAY + randInt(1, 12) * HOUR;
      } else {
        const g = GUEST_REVIEWERS[guestIdx++ % GUEST_REVIEWERS.length];
        name = g.name;
        email = g.email;
        createdAt = now - randInt(10, 60) * DAY;
      }
      createdAt = Math.min(createdAt, now - 2 * HOUR);
      reviews.push({
        id: reviewId++,
        productId: product.id,
        userId,
        reviewerName: name,
        reviewerEmail: email,
        rating: seed.rating,
        comment: seed.comment,
        helpfulVotes: seed.helpful,
        createdAt: iso(createdAt),
        isHidden: !!seed.hidden,
        hiddenAt: seed.hidden ? iso(Math.min(createdAt + 6 * HOUR, now - HOUR)) : null,
      });
    });
  }

  // ── Blog ──
  const blogSeeds: Omit<DemoBlogPost, "id" | "slug" | "updatedAt">[] = [
    {
      title: "Hậu trường buổi chụp bộ sưu tập đầu tiên của Artiz",
      summary:
        "Một buổi chiều nắng, vài tảng đá, chiếc hộp đen và những món phụ kiện in 3D đầu tiên — đây là cách Artiz kể câu chuyện ra mắt.",
      thumbnailUrl: "/images/HK_1.jpg",
      createdAt: iso(launchAt[1] + 9 * DAY),
      isPublished: true,
      isDeleted: false,
      deletedAt: null,
      content: md([
        [
          "Giới thiệu",
          "Bộ ảnh ra mắt đầu tiên của Artiz không được chụp trong studio. Chúng mình mang chiếc AirPods Case ra phố, đặt nó vào túi quần jean, lên những tảng đá thô và cạnh chiếc hộp đen in logo — nơi một món phụ kiện thật sự sống cùng chủ nhân của nó.",
        ],
        [
          "Ý tưởng: đặt sản phẩm vào đời thường",
          "Tinh thần của Artiz là “Every Piece Tells Its Own Story”. Vì vậy thay vì nền trắng vô trùng, chúng mình chọn những khoảnh khắc rất đời: một bàn tay cầm hộp tai nghe, chiếc móc khoá đung đưa bên thắt lưng.\n\nMỗi khung hình là một lát cắt trong ngày của người đeo, và sản phẩm chỉ là một phần của câu chuyện đó.",
        ],
        [
          "Bối cảnh: đá, denim và hộp đen",
          "Bề mặt bạc nhám của sản phẩm nổi bật nhất khi đặt cạnh chất liệu thô. Đá tự nhiên, vải denim bạc màu và chiếc hộp đen in logo xanh neon tạo nên sự tương phản mà chúng mình muốn: thô ráp nhưng tinh xảo.",
        ],
        [
          "Điều chúng mình học được",
          "Ánh sáng tự nhiên buổi chiều là người bạn tốt nhất của lớp sơn satin. Và đôi khi, một bức ảnh hơi nhoè vì chuyển động lại kể chuyện hay hơn mười bức ảnh hoàn hảo.",
        ],
        [
          "Lời cảm ơn",
          "Cảm ơn những người bạn đã làm mẫu tay, cảm ơn những khách hàng đầu tiên đã tin Artiz từ ngày đầu. Bộ sưu tập này là của các bạn.",
        ],
      ]),
    },
    {
      title: "Từ bản vẽ đến tay bạn: quy trình in 3D tại Artiz",
      summary:
        "Mỗi món đồ Artiz đi qua 5 công đoạn — từ phác thảo, dựng mô hình 3D, in resin, hoàn thiện bề mặt đến gắn chip NFC. Cùng xem bên trong xưởng nhé.",
      thumbnailUrl: "/images/HK4.jpg",
      createdAt: iso(now - 280 * DAY),
      isPublished: true,
      isDeleted: false,
      deletedAt: null,
      content: md([
        [
          "Giới thiệu",
          "Một chiếc AirPods Case của Artiz mất khoảng 3 ngày để hoàn thiện. Phần lớn thời gian đó không nằm ở máy in, mà ở bàn tay của những người thợ hoàn thiện.",
        ],
        [
          "Bước 1 – Phác thảo và dựng mô hình 3D",
          "Mọi thiết kế bắt đầu từ bản phác tay. Sau đó đội thiết kế dựng mô hình 3D, đo đạc chính xác từng milimet để vỏ ôm khít sản phẩm mà vẫn giữ thao tác sạc, bấm nút tự nhiên.",
        ],
        [
          "Bước 2 – In 3D bằng resin",
          "Mô hình được in bằng công nghệ resin với độ phân giải lớp rất mỏng, giúp các đường cong tribal sắc nét và bề mặt mịn ngay từ khi ra khỏi máy.",
        ],
        [
          "Bước 3 – Xử lý bề mặt và sơn hoàn thiện",
          "Sau khi rửa và chiếu UV để resin đạt độ cứng tối đa, từng sản phẩm được chà nhám thủ công và phủ lớp sơn bạc satin. Đây là công đoạn quyết định cảm giác “premium” khi cầm trên tay.",
        ],
        [
          "Bước 4 – Gắn chip NFC và kiểm tra chất lượng",
          "Chip NFC được gắn kín bên trong và ghi Digital ID riêng cho từng sản phẩm. Mỗi món đồ đều được kiểm tra độ khít, độ bám sơn và quét thử NFC trước khi đóng gói.",
        ],
        [
          "Đóng gói và giao hàng",
          "Sản phẩm được đặt trong hộp đen có lót xốp, kèm sticker và thẻ hướng dẫn. Đơn hàng được giao toàn quốc với phí đồng giá 50.000₫.",
        ],
      ]),
    },
    {
      title: "5 cách bảo quản phụ kiện resin in 3D luôn như mới",
      summary:
        "Resin in 3D bền hơn bạn nghĩ, nhưng vài thói quen nhỏ sẽ giúp lớp sơn bạc giữ được vẻ đẹp như ngày đầu mở hộp.",
      thumbnailUrl: "/images/lighter.png",
      createdAt: iso(launchAt[2] + 21 * DAY),
      isPublished: true,
      isDeleted: false,
      deletedAt: null,
      content: md([
        [
          "Giới thiệu",
          "Sau vài tháng ra mắt, câu hỏi chúng mình nhận nhiều nhất là: “Dùng lâu có bị tróc sơn không?”. Câu trả lời là không, nếu bạn để ý 5 điều dưới đây.",
        ],
        [
          "1. Tránh nắng gắt và nhiệt độ cao",
          "Đừng để sản phẩm trên táp-lô ô tô hay gần bếp. Nhiệt độ cao kéo dài có thể làm resin biến dạng nhẹ và lớp sơn xỉn màu.",
        ],
        [
          "2. Hạn chế tiếp xúc với nước và hoá chất",
          "Lỡ dính nước thì chỉ cần lau khô ngay. Tránh nước hoa, cồn và các chất tẩy rửa mạnh vì chúng có thể làm mờ lớp hoàn thiện.",
        ],
        [
          "3. Lau chùi đúng cách",
          "Dùng khăn microfiber mềm và khô. Với các khe hoạ tiết nhỏ, một chiếc cọ mềm là đủ để làm sạch bụi.",
        ],
        [
          "4. Cất giữ khi không sử dụng",
          "Hãy cất sản phẩm vào hộp đen đi kèm để tránh va quẹt với chìa khoá hay đồ kim loại khác trong túi.",
        ],
        [
          "5. Kiểm tra móc khoá định kỳ",
          "Với Lighter và Smart Key, hãy kiểm tra khoen và móc carabiner mỗi tháng một lần để đảm bảo chúng vẫn chắc chắn.",
        ],
        [
          "Khi nào cần liên hệ bảo hành?",
          "Nếu lớp sơn bong tróc hoặc sản phẩm nứt trong thời gian bảo hành mà không do va đập mạnh, hãy gửi ảnh cho Artiz qua trang Liên hệ — chúng mình sẽ hỗ trợ ngay.",
        ],
      ]),
    },
    {
      title: "Digital ID & NFC: vì sao mỗi món đồ Artiz là độc bản",
      summary:
        "Chạm điện thoại vào sản phẩm, bạn sẽ thấy hồ sơ riêng của nó: số hiệu phiên bản, ngày hoàn thiện và câu chuyện phía sau. Đây là cách Digital ID hoạt động.",
      thumbnailUrl: "/images/airpodAtNfc.png",
      createdAt: iso(now - 150 * DAY),
      isPublished: true,
      isDeleted: false,
      deletedAt: null,
      content: md([
        [
          "Giới thiệu",
          "Mỗi sản phẩm Artiz đều mang trong mình một con chip NFC nhỏ. Nó không cần pin, không cần ứng dụng — chỉ cần chạm điện thoại là bạn mở được hồ sơ của món đồ.",
        ],
        [
          "Digital ID là gì?",
          "Digital ID là “giấy khai sinh số” của sản phẩm: số hiệu phiên bản, ngày hoàn thiện, người thợ phụ trách và câu chuyện thiết kế. Không có hai sản phẩm nào trùng Digital ID.",
        ],
        [
          "Cách xác thực sản phẩm",
          "Với iPhone XS trở lên và hầu hết điện thoại Android có NFC, bạn chỉ cần mở khoá màn hình và chạm nhẹ sản phẩm vào mặt lưng điện thoại khoảng 1–2 giây. Trang Digital ID sẽ tự động hiện ra.",
        ],
        [
          "Chống hàng nhái",
          "Dữ liệu trên chip được mã hoá. Một sản phẩm sao chép có thể giống về hình dáng, nhưng không thể có Digital ID hợp lệ trong hệ thống của Artiz.",
        ],
        [
          "Câu chuyện của riêng bạn",
          "Trong tương lai, chủ sở hữu sẽ có thể viết thêm lời nhắn vào hồ sơ — để khi món đồ được trao tặng, câu chuyện vẫn tiếp tục.",
        ],
      ]),
    },
    {
      title: "Ra mắt Smart Key – vỏ chìa khoá thông minh in 3D",
      summary:
        "Sau AirPods Case và Lighter, Smart Key là thành viên mới nhất trong gia đình Artiz: bảo vệ chìa khoá xe với hoạ tiết rỗng đặc trưng và chip NFC Digital ID.",
      thumbnailUrl: "/images/2.jpg",
      createdAt: iso(launchAt[3]),
      isPublished: true,
      isDeleted: false,
      deletedAt: null,
      content: md([
        [
          "Giới thiệu",
          "Chìa khoá xe là món đồ bạn cầm lên mỗi ngày. Vậy tại sao nó không thể kể câu chuyện của bạn? Smart Key ra đời từ câu hỏi đó.",
        ],
        [
          "Thiết kế hoạ tiết rỗng",
          "Khác với hai sản phẩm trước, Smart Key dùng hoạ tiết rỗng để lộ một phần chìa khoá bên trong. Thiết kế này giúp sản phẩm nhẹ hơn, thoáng hơn mà vẫn đủ cứng cáp để bảo vệ khỏi trầy xước.",
        ],
        [
          "Giữ nguyên trải nghiệm bấm nút",
          "Các vị trí nút bấm được khoét chính xác theo từng mẫu chìa khoá, nên bạn vẫn mở cửa, khoá xe như bình thường.",
        ],
        [
          "Tương thích",
          "Smart Key tương thích nhiều dòng chìa khoá thông minh phổ biến. Trước khi đặt hàng, bạn có thể gửi ảnh chìa khoá cho Artiz để được kiểm tra miễn phí.",
        ],
        [
          "Đặt hàng",
          "Smart Key có sẵn trên website với giá 1.090.000₫, kèm móc xoay 360° và hộp quà đen đặc trưng của Artiz.",
        ],
      ]),
    },
    {
      title: "Đặt thiết kế riêng: biến ý tưởng của bạn thành món đồ độc bản",
      summary:
        "Muốn một món phụ kiện mang tên bạn, logo nhóm hay hoạ tiết riêng? Artiz nhận thiết kế theo yêu cầu — đây là quy trình từ ý tưởng đến thành phẩm.",
      thumbnailUrl: "/images/hk3.jpg",
      createdAt: iso(now - 40 * DAY),
      isPublished: true,
      isDeleted: false,
      deletedAt: null,
      content: md([
        [
          "Giới thiệu",
          "Ngoài các sản phẩm có sẵn, Artiz nhận thiết kế riêng cho cá nhân, nhóm bạn và thương hiệu. Mỗi đơn custom là một câu chuyện hoàn toàn mới.",
        ],
        [
          "Quy trình đặt thiết kế riêng",
          "Bạn gửi ý tưởng qua trang Liên hệ: hình ảnh tham khảo, chữ hoặc logo muốn thể hiện. Đội thiết kế sẽ dựng mô hình 3D và gửi bạn duyệt trong 2–3 ngày làm việc.\n\nSau khi bạn chốt mẫu, sản phẩm được in, hoàn thiện và gắn Digital ID như mọi món đồ khác của Artiz.",
        ],
        [
          "Thời gian và chi phí",
          "Một đơn custom thường hoàn thành trong 7–10 ngày. Chi phí phụ thuộc độ phức tạp của thiết kế và số lượng, với ưu đãi cho đơn từ 10 sản phẩm.",
        ],
        [
          "Những ý tưởng khách hàng đã thực hiện",
          "Bộ Lighter khắc tên cho một nhóm bạn thân, AirPods Case mang logo câu lạc bộ, hay Smart Key theo hoạ tiết hình xăm của chính chủ nhân — mỗi món đều là độc nhất.",
        ],
        [
          "Bắt đầu như thế nào?",
          "Hãy ghé trang Liên hệ và để lại lời nhắn. Artiz sẽ phản hồi trong vòng 24 giờ.",
        ],
      ]),
    },
    {
      title: "Sắp ra mắt: ốp điện thoại Spider Web",
      summary:
        "Thiết kế ốp điện thoại hoạ tiết mạng nhện đang ở giai đoạn dựng mô hình 3D. Đây là bản nháp — chưa công bố.",
      thumbnailUrl: "/images/iphone.jpg",
      createdAt: iso(now - 3 * DAY),
      isPublished: false,
      isDeleted: false,
      deletedAt: null,
      content: md([
        [
          "Giới thiệu",
          "Sản phẩm thứ tư của Artiz: ốp điện thoại với hoạ tiết mạng nhện bao quanh thân máy, đang trong giai đoạn hoàn thiện mô hình.",
        ],
        [
          "Tiến độ",
          "Bản dựng wireframe đã hoàn tất, đội thiết kế đang thử nghiệm độ dày khung để cân bằng giữa độ bền và trọng lượng.",
        ],
      ]),
    },
    {
      title: "Flash sale 11.11 – giảm 15% toàn bộ sản phẩm",
      summary: "Chương trình ưu đãi 11.11 đã kết thúc. Cảm ơn bạn đã ủng hộ Artiz!",
      thumbnailUrl: "/images/HK4.jpg",
      createdAt: iso(now - 37 * DAY),
      isPublished: true,
      isDeleted: true,
      deletedAt: iso(now - 28 * DAY),
      content: md([
        [
          "Giới thiệu",
          "Từ 0h ngày 11.11 đến hết 23h59 ngày 12.11, toàn bộ sản phẩm Artiz được giảm 15%.",
        ],
      ]),
    },
  ];
  const blogPosts: DemoBlogPost[] = blogSeeds
    .slice()
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((p, i) => ({ ...p, id: i + 1, slug: slugify(p.title), updatedAt: null }));

  // ── Feedback từ trang Liên hệ ──
  const u = (id: number) => users.find((x) => x.id === id)!;
  const feedbackSeeds: Omit<DemoFeedback, "id">[] = [
    {
      name: demoUser.name,
      email: demoUser.email,
      phone: demoUser.phone,
      message: "Cho mình hỏi AirPods Case có vừa AirPods Pro 2 bản USB-C không ạ? Mình sợ bị lệch cổng sạc.",
      adminReply:
        "Chào bạn Tâm, AirPods Case tương thích cả AirPods Pro 2 bản Lightning và USB-C, phần khoét cổng sạc đã được tính sẵn. Bạn yên tâm đặt nhé! – Artiz",
      createdAt: iso(now - 72 * DAY),
      repliedAt: iso(now - 72 * DAY + 3 * HOUR),
    },
    {
      name: u(5).name,
      email: u(5).email,
      phone: u(5).phone,
      message:
        "Nhóm mình 10 người muốn đặt Lighter khắc tên riêng từng người làm quà kỷ niệm, shop có nhận không ạ?",
      adminReply:
        "Artiz có nhận đặt thiết kế riêng theo nhóm. Bạn gửi giúp danh sách tên và font chữ mong muốn qua email, bên mình sẽ gửi bản dựng 3D để duyệt trong 2–3 ngày làm việc nhé.",
      createdAt: iso(now - 46 * DAY),
      repliedAt: iso(now - 46 * DAY + 5 * HOUR),
    },
    {
      name: u(6).name,
      email: u(6).email,
      phone: u(6).phone,
      message: "Mình chạm NFC bằng iPhone mà không thấy gì hiện lên, có cần cài app không shop?",
      adminReply:
        "Với iPhone XS trở lên bạn không cần cài app. Bạn mở khoá màn hình và chạm nhẹ sản phẩm vào phần đỉnh mặt lưng điện thoại khoảng 1–2 giây. Với iPhone 7–X, bạn bật mục Đọc thẻ NFC trong Trung tâm điều khiển nhé.",
      createdAt: iso(now - 31 * DAY),
      repliedAt: iso(now - 31 * DAY + 2 * HOUR),
    },
    {
      name: "Võ Thanh Hằng",
      email: "thanhhang.collab@example.com",
      phone: "0938111222",
      message:
        "Bên mình là local brand thời trang, muốn hợp tác làm một bộ phụ kiện capsule cho BST xuân. Artiz có nhận collab không ạ?",
      adminReply:
        "Cảm ơn bạn đã quan tâm! Artiz rất sẵn lòng trao đổi. Bạn gửi moodboard và số lượng dự kiến qua email, team sẽ liên hệ lại trong tuần này.",
      createdAt: iso(now - 18 * DAY),
      repliedAt: iso(now - 17 * DAY),
    },
    {
      name: u(4).name,
      email: u(4).email,
      phone: u(4).phone,
      message: "Ship ra Hà Nội mất bao lâu vậy shop?",
      adminReply: "Đơn đi Hà Nội thường mất 2–4 ngày làm việc, phí ship đồng giá 50.000₫ bạn nhé.",
      createdAt: iso(now - 9 * DAY),
      repliedAt: iso(now - 9 * DAY + 1 * HOUR),
    },
    {
      name: "Daniel Nguyễn",
      email: "daniel.ng@example.com",
      phone: null,
      message: "Shop có ship quốc tế sang Úc không ạ? Mình muốn mua Smart Key làm quà.",
      adminReply: null,
      createdAt: iso(now - 2 * DAY - 4 * HOUR),
      repliedAt: null,
    },
    {
      name: u(7).name,
      email: u(7).email,
      phone: u(7).phone,
      message: "Mình muốn đổi móc carabiner của Lighter sang loại khoen tròn được không ạ?",
      adminReply: null,
      createdAt: iso(now - 1 * DAY - 6 * HOUR),
      repliedAt: null,
    },
    {
      name: "Cửa hàng Phụ Kiện Mộc",
      email: "phukienmoc@example.com",
      phone: "0263222333",
      message: "Bên mình muốn lấy sỉ 30 chiếc AirPods Case để bán tại cửa hàng ở Đà Lạt, nhờ shop báo giá sỉ giúp.",
      adminReply: null,
      createdAt: iso(now - 5 * HOUR),
      repliedAt: null,
    },
  ];
  const feedbacks: DemoFeedback[] = feedbackSeeds.map((f, i) => ({ ...f, id: i + 1 }));

  return {
    version: DEMO_DB_VERSION,
    seededAt: iso(now),
    users,
    products,
    orders,
    reviews,
    blogPosts,
    feedbacks,
  };
}
