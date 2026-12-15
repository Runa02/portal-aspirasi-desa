import {
  Bus, Construction, Droplets, FolderTree, GraduationCap, Hospital, Lightbulb,
  Shield, Trash2, Trees, Users, Wifi,
} from "lucide-react";

export const defaultIcon = "folder-tree";
export const icons = new Map([
  [defaultIcon, { label: "Umum", Icon: FolderTree }],
  ["construction", { label: "Infrastruktur", Icon: Construction }],
  ["droplets", { label: "Air & Drainase", Icon: Droplets }],
  ["shield", { label: "Keamanan", Icon: Shield }],
  ["trash", { label: "Kebersihan", Icon: Trash2 }],
  ["hospital", { label: "Kesehatan", Icon: Hospital }],
  ["graduation-cap", { label: "Pendidikan", Icon: GraduationCap }],
  ["lightbulb", { label: "Penerangan", Icon: Lightbulb }],
  ["users", { label: "Sosial", Icon: Users }],
  ["trees", { label: "Lingkungan", Icon: Trees }],
  ["bus", { label: "Transportasi", Icon: Bus }],
  ["wifi", { label: "Internet", Icon: Wifi }],
]);

export function resolveCategoryIcon(icon, category) {
  if (icons.has(icon)) return icons.get(icon).Icon;
  const name = category?.trim().toLowerCase();
  if (name === "drainase") return Droplets;
  const match = Array.from(icons.values()).find(({ label }) => label.toLowerCase() === name);
  return match?.Icon ?? FolderTree;
}
