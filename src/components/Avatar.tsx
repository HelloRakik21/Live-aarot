import type { User } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Round profile picture; falls back to the first letter of the name. */
export function Avatar({ user, className }: { user: Pick<User, "name" | "avatar">; className?: string }) {
  return (
    <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-full bg-secondary font-bold text-primary", className)}>
      {user.avatar ? <img src={user.avatar} alt="" className="size-full object-cover" /> : (user.name.trim().charAt(0) || "?")}
    </span>
  );
}

/** Centre-crops the picked file to a 256px square JPEG data URL (small enough for localStorage). */
export function fileToAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) return reject(new Error("ছবি বাছাই করুন"));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height), S = 256;
      const c = document.createElement("canvas"); c.width = c.height = S;
      c.getContext("2d")!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, S, S);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("ছবিটি পড়া যায়নি")); };
    img.src = url;
  });
}
