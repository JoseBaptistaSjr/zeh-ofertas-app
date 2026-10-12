import { CATEGORIES, CATEGORY_META } from '../categories';

// Espelha OfferCategory da API (zeh-ofertas-hub: offers/domain/offer-category.enum.ts).
// Se a API ganhar ou perder uma categoria, este teste avisa que o app precisa acompanhar.
const API_CATEGORIES = ['TECH', 'HOME', 'SMARTPHONES', 'AUDIO', 'BEAUTY', 'OTHER'];

describe('categories', () => {
  it('should cover exactly the categories the API accepts', () => {
    expect(CATEGORIES.map((c) => c.slug).sort()).toEqual([...API_CATEGORIES].sort());
  });

  it('should give every category a label and an icon', () => {
    for (const category of CATEGORIES) {
      expect(category.label.trim()).not.toBe('');
      expect(category.icon).toMatch(/-outline$/);
    }
  });

  it('should keep CATEGORIES in sync with CATEGORY_META', () => {
    for (const { slug, label, icon } of CATEGORIES) {
      expect(CATEGORY_META[slug]).toEqual({ label, icon });
    }
  });
});
