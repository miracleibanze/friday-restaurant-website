import { connectToDatabase } from "@/lib/db";
import { MenuItem } from "@/lib/models/menu-item";

export async function ensureMenuDatabaseConnected() {
  await connectToDatabase();
}

export async function getMenuItems() {
  await ensureMenuDatabaseConnected();
  return MenuItem.find().sort({ createdAt: 1 }).lean();
}

export function serializeMenuItem(item: {
  id: string;
  name: string;
  slug: string;
  category?: string | { name?: string; slug?: string; id?: string };
  description: string;
  longDescription?: string;
  price: number;
  available: boolean;
  prepTime: number;
  image: string;
  rating?: number;
  calories?: number;
}) {
  return {
    id: item.id,
    name: item.name,
    slug: item.slug,
    category: serializeCategory(item.category, item.name),
    description: item.description,
    longDescription: item.longDescription ?? "",
    price: item.price,
    available: item.available,
    prepTime: item.prepTime,
    image: item.image ?? "",
    rating: item.rating,
    calories: item.calories,
  };
}

function serializeCategory(
  category: string | { name?: string; slug?: string; id?: string } | undefined,
  name: string,
) {
  const categoryName =
    typeof category === "string" ? category : category?.name;
  const inferredName =
    categoryName ||
    (/fish/i.test(name)
      ? "Fish"
      : /burger/i.test(name)
        ? "Burgers"
        : /chicken|beef|chips masala|shuaima|wrap/i.test(name)
          ? "Chicken"
          : "");
  if (!inferredName) return undefined;
  const slug = inferredName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return { id: slug, name: inferredName, slug };
}
