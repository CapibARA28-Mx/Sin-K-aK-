export type OpenFoodFactsProduct = {
  id: string;
  name: string;
  brand: string;
  imageUrl?: string;
};

type RawOffProduct = {
  code?: string;
  product_name?: string;
  product_name_es?: string;
  brands?: string;
  image_front_thumb_url?: string;
  image_small_url?: string;
};

type RawOffResponse = {
  products?: RawOffProduct[];
};

const OPEN_FOOD_FACTS_SEARCH_URL = 'https://world.openfoodfacts.org/cgi/search.pl';

export async function searchOpenFoodFacts(
  query: string
): Promise<OpenFoodFactsProduct[]> {
  const cleaned = query.trim();
  if (cleaned.length < 2) return [];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const url =
      `${OPEN_FOOD_FACTS_SEARCH_URL}?search_terms=${encodeURIComponent(cleaned)}` +
      '&search_simple=1&action=process&json=1&page_size=6&lc=es';

    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });

    if (!response.ok) return [];
    const data = (await response.json()) as RawOffResponse;
    const products = data.products ?? [];

    return products
      .map((item, idx): OpenFoodFactsProduct | null => {
        const name = (item.product_name_es || item.product_name || '').trim();
        if (!name) return null;
        return {
          id: item.code || `off-${idx}`,
          name,
          brand: (item.brands || '').split(',')[0]?.trim() || 'Open Food Facts',
          imageUrl: item.image_front_thumb_url || item.image_small_url
        };
      })
      .filter((item): item is OpenFoodFactsProduct => item !== null);
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}
