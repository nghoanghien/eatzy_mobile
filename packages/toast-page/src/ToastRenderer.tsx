
import { Check } from "lucide-react";
import { motion } from "motion/react";
import { Heart, HeartOff, AlertCircle, Store, Bike, ChevronRight, Trash2, MessageSquare } from "lucide-react";
import { SileoOptions } from "sileo";

export type ToastActionType =
  | "favorite_add"
  | "favorite_remove"
  | "favorite_error"
  | "review_validation"
  | "review_restaurant_success"
  | "review_restaurant_error"
  | "review_driver_success"
  | "review_driver_error"
  | "order_cancel"
  | "order_place"
  | "cart_add"
  | "profile_update_success"
  | "profile_update_error"
  | "store_closed"
  | "chat_message"
  | "error";

export interface ExtendedToastOptions extends SileoOptions {
  actionType?: ToastActionType;
  avatarUrl?: string;
  onViewOrder?: () => void;
  onReply?: () => void;
  dishOptions?: string[];
}

export function renderCustomDescription(opts: ExtendedToastOptions) {
  if (!opts.actionType) return null;

  switch (opts.actionType) {
    case "favorite_add":
      return (
        <div className="flex items-center justify-between w-full py-1">
          <div className="flex items-center gap-4">
            <motion.div
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
              className="relative flex items-center justify-center"
            >
              <div className="absolute inset-0 bg-rose-500/20 opacity-20 blur-xl rounded-full" />
              <div className="relative w-10 h-10 bg-rose-500 rounded-2xl flex items-center justify-center shadow-lg shadow-rose-500/30">
                <Heart className="w-6 h-6 text-black fill-black" />
              </div>
            </motion.div>

            <div className="flex flex-col text-left">
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="text-white font-anton font-bold text-[17px] leading-tight uppercase tracking-wide"
              >
                {String(opts.description)}
              </motion.span>
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 0.5, x: 0 }}
                transition={{ delay: 0.2 }}
                className="text-white text-[12px]"
              >
                {opts.title}
              </motion.span>
            </div>
          </div>
        </div>
      );

    case "favorite_remove":
      return (
        <div className="flex items-center justify-between w-full py-1">
          <div className="flex items-center gap-4">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-10 h-10 bg-white/10 rounded-2xl flex items-center justify-center border border-white/5"
            >
              <HeartOff className="w-5 h-5 text-white/40" />
            </motion.div>

            <div className="flex flex-col text-left">
              <span className="text-white/90 font-anton font-bold text-[17px] leading-tight uppercase tracking-wide">
                {String(opts.description)}
              </span>
              <span className="text-white/40 text-[12px]">
                {opts.title}
              </span>
            </div>
          </div>

          <div className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center opacity-40">
            <ChevronRight className="w-4 h-4 text-white" />
          </div>
        </div>
      );

    case "review_validation":
      return (
        <div className="flex items-center gap-4 py-1">
          <motion.div
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 0.5, repeat: 1 }}
            className="w-10 h-10 bg-warning/20 rounded-2xl flex items-center justify-center border border-warning/30"
          >
            <AlertCircle className="w-6 h-6 text-warning" />
          </motion.div>
          <div className="flex flex-col flex-1 text-left">
            <span className="font-bold text-[15px] leading-tight text-warning">
              Thông tin còn thiếu
            </span>
            <span className="text-white/40 text-[12px] line-clamp-1">
              {String(opts.title)}
            </span>
          </div>
        </div>
      );

    case "error":
    case "favorite_error":
    case "review_restaurant_error":
    case "review_driver_error":
    case "profile_update_error":
      return (
        <div className="flex items-start gap-4 py-1">
          <motion.div
            animate={{ x: [-4, 4, -4, 4, 0] }}
            transition={{ duration: 0.4 }}
            className="w-10 h-10 bg-danger/20 rounded-2xl flex items-center justify-center border border-danger/30 shrink-0"
          >
            <AlertCircle className="w-6 h-6 text-danger" />
          </motion.div>
          <div className="flex flex-col flex-1 text-left">
            <span className="font-bold text-[15px] leading-tight text-danger mb-0.5">
              Thao tác ko thành công
            </span>
            <span className="text-white/40 text-[12px] leading-snug">
              {String(opts.description || opts.title)}
            </span>
          </div>
        </div>
      );

    case "order_place":
      return (
        <div className="flex flex-col w-full py-2 gap-5">
          <div className="flex items-center gap-4">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-14 h-14 rounded-[22px] overflow-hidden border-2 border-white/50 shrink-0"
            >
              <img
                src={opts.avatarUrl || "https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=2670&auto=format&fit=crop"}
                className="w-full h-full object-cover"
                alt="Restaurant"
              />
            </motion.div>

            <div className="flex-1 min-w-0">
              <h4 className="text-white font-anton font-bold text-[19px] leading-tight truncate uppercase">
                {opts.title || "Pizza 4P's"}
              </h4>
              <p className="text-white/60 text-[13px] mt-1 font-medium">
                Đang tìm tài xế phù hợp...
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <motion.button
              whileHover={{ scale: 1.02, backgroundColor: "rgba(255,255,255,0.15)" }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                opts.onViewOrder?.();
                // Tự động clear toast khi nhấn nút
                const clearBadge = document.querySelector('[data-sileo-clear]');
                if (clearBadge) (clearBadge as HTMLElement).click();
              }}
              className="w-full py-3 rounded-2xl bg-white/10 border border-white/5 text-white font-bold text-sm transition-all hover:bg-white/20"
            >
              Xem đơn hàng
            </motion.button>
          </div>
        </div>
      );

    case "order_cancel":
      return (
        <div className="flex items-center justify-between w-full py-1">
          <div className="flex items-center gap-4">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, x: [-2, 2, -2, 2, 0] }}
              transition={{
                scale: { type: "spring", stiffness: 400, damping: 20 },
              }}
              className="w-10 h-10 bg-primary/20 rounded-2xl flex items-center justify-center border border-primary/30"
            >
              <Trash2 className="w-5 h-5 text-primary" />
            </motion.div>

            <div className="flex flex-col text-left">
              <span className="text-white font-semibold text-[15px] leading-tight">
                {String(opts.description || "Hủy đơn hàng")}
              </span>
              <span className="text-white/40 text-[12px]">
                {opts.title || "Đơn hàng đã được hủy"}
              </span>
            </div>
          </div>
        </div>
      );

    case "cart_add":
      return (
        <div className="flex items-center gap-3 py-1">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-12 h-12 shrink-0"
          >
            <img
              src={opts.avatarUrl || "https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=2670&auto=format&fit=crop"}
              alt="Dish"
              className="w-full h-full object-cover rounded-2xl border-2 border-white"
            />
          </motion.div>

          <div className="flex flex-col flex-1 min-w-0">
            <h4 className="text-white font-anton font-bold text-[17px] leading-tight uppercase whitespace-normal">
              {opts.description || "Pizza Margherita"}
            </h4>
            <div className="flex flex-wrap gap-1 mt-1">
              {opts.dishOptions && opts.dishOptions.length > 0 ? (
                <span className="text-white/50 text-[11px] font-medium italic whitespace-normal pr-2">
                  {opts.dishOptions.join(", ")}
                </span>
              ) : (
                <span className="text-white/40 text-[10px] font-medium">Đã sẵn sàng để thưởng thức!</span>
              )}
            </div>
          </div>
        </div>
      );

    case "review_restaurant_success":
    case "review_driver_success":
      const isRestaurant = opts.actionType === "review_restaurant_success";
      return (
        <div className="flex items-center gap-4 py-1">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative w-10 h-10 bg-primary rounded-2xl flex items-center justify-center shadow-lg shadow-primary/30 overflow-hidden"
          >
            <div className="absolute inset-0 bg-primary/20 opacity-20 blur-xl rounded-full" />
            {opts.avatarUrl ? (
              <img
                src={opts.avatarUrl}
                alt="Avatar"
                className="relative w-full h-full object-cover rounded-2xl border-2 border-white"
              />
            ) : isRestaurant ? (
              <Store className="relative w-5 h-5 text-black fill-black" />
            ) : (
              <Bike className="relative w-5 h-5 text-black fill-black" />
            )}
          </motion.div>
          <div className="flex flex-col text-left">
            <div className="flex items-center gap-1">
              <span className="text-white font-semibold text-[15px] leading-tight">
                {opts.title}
              </span>
            </div>
            <span className="text-white/40 text-[12px] line-clamp-1">
              {String(opts.description)}
            </span>
          </div>
        </div>
      );

    case "profile_update_success":
      return (
        <div className="flex items-center gap-4 py-1">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative w-12 h-12 shrink-0 shadow-xl shadow-lime-500/20"
          >
            <div className="absolute inset-x-0 bottom-0 top-1/2 bg-lime-500/10 blur-xl rounded-full" />
            <img
              src={opts.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=1000&auto=format&fit=crop"}
              alt="Avatar"
              className="relative w-full h-full object-cover rounded-2xl border-2 border-white"
            />
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, type: "spring", stiffness: 400 }}
              className="absolute -bottom-1 -right-1 w-5 h-5 bg-lime-500 text-black rounded-full flex items-center justify-center border-2 border-slate-900 shadow-lg"
            >
              <Check size={10} strokeWidth={4} />
            </motion.div>
          </motion.div>
          <div className="flex flex-col text-left gap-1">
            <h4 className="text-white font-semibold text-[15px] leading-tight">
              {opts.title || "Cập nhật thành công"}
            </h4>
            <p className="text-white/50 text-[12px] font-medium leading-snug">
              {String(opts.description || "Thông tin của bạn đã được lưu lại")}
            </p>
          </div>
        </div>
      );

    case "store_closed":
      return (
        <div className="flex items-center gap-4 py-1">
          <motion.div
            animate={{ x: [-2, 2, -2, 2, 0] }}
            transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 2 }}
            className="w-12 h-12 bg-red-500/20 rounded-2xl flex items-center justify-center border border-red-500/30 shrink-0 shadow-lg shadow-red-500/10"
          >
            <div className="relative">
              <Store className="w-7 h-7 text-red-500" strokeWidth={2.5} />
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-slate-900 flex items-center justify-center"
              >
                <div className="w-1.5 h-1.5 bg-white rounded-full" />
              </motion.div>
            </div>
          </motion.div>
          <div className="flex flex-col flex-1 text-left min-w-0">
            <span className="font-semibold text-[17px] leading-tight text-red-500 tracking-tight">
              Nhà hàng tạm đóng cửa
            </span>
            <span className="text-white/50 text-[12px] leading-snug truncate mt-0.5">
              {String(opts.description || "Vui lòng chọn quán khác hoặc quay lại sau nhé!")}
            </span>
          </div>
          <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center opacity-30">
            <ChevronRight className="w-4 h-4 text-white" />
          </div>
        </div>
      );

    case "chat_message":
      return (
        <div className="flex flex-col w-full py-2 gap-3">
          <div className="flex items-center gap-3">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-12 h-12 rounded-full overflow-hidden border-2 border-white/20 shrink-0 bg-white/10 flex items-center justify-center"
            >
              {opts.avatarUrl ? (
                <img
                  src={opts.avatarUrl}
                  className="w-full h-full object-cover"
                  alt="Avatar"
                />
              ) : (
                <Bike className="w-6 h-6 text-white" />
              )}
            </motion.div>

            <div className="flex-1 min-w-0 text-left">
              <div className="flex items-center justify-between">
                <h4 className="text-white font-bold text-[15px] leading-tight truncate">
                  {opts.title || "Tài xế"}
                </h4>
                <span className="text-[10px] text-white/40 font-semibold bg-white/5 px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Tin nhắn mới
                </span>
              </div>
              <p className="text-white/80 text-[13px] mt-1 font-medium line-clamp-2">
                {String(opts.description)}
              </p>
            </div>
          </div>

          <div className="flex gap-2 mt-1">
            <motion.button
              whileHover={{ scale: 1.02, backgroundColor: "rgba(255,255,255,0.15)" }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                opts.onReply?.();
                // Close the toast
                const clearBtn = document.querySelector('[data-sileo-clear]');
                if (clearBtn) (clearBtn as HTMLElement).click();
              }}
              className="flex-1 py-2.5 rounded-xl bg-white/10 border border-white/5 text-white font-bold text-xs transition-all hover:bg-white/20"
            >
              Trả lời
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                // Just dismiss
                const clearBtn = document.querySelector('[data-sileo-clear]');
                if (clearBtn) (clearBtn as HTMLElement).click();
              }}
              className="px-4 py-2.5 rounded-xl bg-transparent text-white/50 font-bold text-xs transition-all hover:text-white"
            >
              Bỏ qua
            </motion.button>
          </div>
        </div>
      );

    default:
      return null;
  }
}
