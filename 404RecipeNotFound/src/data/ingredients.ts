//The ingredients the backend knows about, copied from its seed data
//(COM619-Controller src/main/resources/db/changelog/changelogs/data/ingredients.csv, same uuids).
//The backend has no endpoint to list or add ingredients, and PUT /api/v1/recipe/{uuid} answers 400 "Unknown ingredient"
//for anything else, so a recipe can only use these. If the seed file changes, update this list to match.

export interface CatalogueIngredient {
  uuid: string
  name: string
  description: string
}

export const INGREDIENT_CATALOGUE: readonly CatalogueIngredient[] = [
  {
    uuid: '550e8400-e29b-41d4-a716-446655440001',
    name: 'All-Purpose Flour',
    description: 'Versatile wheat flour for cakes, biscuits, and pie crusts',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440002',
    name: 'Cake Flour',
    description: 'Finely milled low-protein flour for tender sponge cakes',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440003',
    name: 'Self-Raising Flour',
    description: 'Flour pre-blended with baking powder and salt',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440004',
    name: 'Wholemeal Flour',
    description: 'Whole-grain wheat flour for rustic biscuits and crusts',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440005',
    name: 'Almond Flour',
    description: 'Finely ground blanched almonds for macarons and tarts',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440006',
    name: 'Cornstarch',
    description: 'Fine corn starch used to thicken fruit pie fillings',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440007',
    name: 'Rolled Oats',
    description: 'Whole oat flakes for flapjacks, crumbles, and oat biscuits',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440008',
    name: 'Caster Sugar',
    description: 'Fine white sugar that dissolves quickly in batters and meringues',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440009',
    name: 'Granulated Sugar',
    description: 'Standard white sugar for general baking and syrups',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440010',
    name: 'Icing Sugar',
    description: 'Powdered sugar for glazes, buttercream, and dusting',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440011',
    name: 'Light Brown Sugar',
    description: 'Soft sugar with light molasses for chewy cookies and cakes',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440012',
    name: 'Dark Brown Sugar',
    description: 'Rich molasses-heavy sugar for gingerbread and pecan pies',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440013',
    name: 'Demerara Sugar',
    description: 'Coarse golden cane sugar for crunchy pie and muffin tops',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440014',
    name: 'Golden Syrup',
    description: 'Amber inverted sugar syrup for treacle tarts and flapjacks',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440015',
    name: 'Honey',
    description: 'Natural liquid sweetener for cakes and glazed pastries',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440016',
    name: 'Maple Syrup',
    description: 'Pure tree sap syrup for pecan pies and autumn bakes',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440017',
    name: 'Unsalted Butter',
    description: 'Sweet cream butter for controlled salt levels in pastry and cakes',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440018',
    name: 'Salted Butter',
    description: 'Butter with added salt for shortbread and caramel',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440019',
    name: 'Vegetable Shortening',
    description: 'Solid vegetable fat for flaky pie crusts',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440020',
    name: 'Neutral Vegetable Oil',
    description: 'Flavorless oil for moist sponge and carrot cakes',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440021',
    name: 'Coconut Oil',
    description: 'Plant-based fat for dairy-free biscuits and brownies',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440022',
    name: 'Large Eggs',
    description: 'Whole eggs for structure, richness, and leavening',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440023',
    name: 'Whole Milk',
    description: 'Full-fat milk for tender cake crumbs and custards',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440024',
    name: 'Double Cream',
    description: 'Heavy whipping cream for ganache, fillings, and toppings',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440025',
    name: 'Buttermilk',
    description: 'Tangy fermented dairy for tender scones and red velvet cake',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440026',
    name: 'Sour Cream',
    description: 'Thick cultured cream for moist pound cakes and cheesecakes',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440027',
    name: 'Cream Cheese',
    description: 'Soft fresh cheese for frostings and baked cheesecakes',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440028',
    name: 'Sweetened Condensed Milk',
    description: 'Thickened sweet milk for caramel slices and key lime pie',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440029',
    name: 'Baking Powder',
    description: 'Double-acting chemical leavener for cakes and scones',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440030',
    name: 'Baking Soda',
    description: 'Sodium bicarbonate activated by acidic ingredients',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440031',
    name: 'Cream of Tartar',
    description: 'Acidic powder used to stabilize whipped egg whites',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440032',
    name: 'Fine Sea Salt',
    description: 'Essential seasoning to balance sweetness in all bakes',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440033',
    name: 'Vanilla Extract',
    description: 'Pure vanilla flavoring for batters, creams, and custards',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440034',
    name: 'Almond Extract',
    description: 'Concentrated almond flavoring for frangipane and biscuits',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440035',
    name: 'Ground Cinnamon',
    description: 'Warm sweet spice for apple pies and cinnamon rolls',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440036',
    name: 'Ground Nutmeg',
    description: 'Aromatic spice for custards, pumpkin pie, and spice cakes',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440037',
    name: 'Ground Ginger',
    description: 'Zesty dried ginger for gingernuts and gingerbread',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440038',
    name: 'Mixed Spice',
    description: 'British blend of cinnamon, coriander, nutmeg, and cloves',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440039',
    name: 'Cocoa Powder',
    description: 'Unsweetened Dutch-processed cocoa for chocolate cakes',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440040',
    name: 'Dark Chocolate Chips',
    description: '70% cocoa chips for cookies, muffins, and ganache',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440041',
    name: 'Milk Chocolate Chips',
    description: 'Sweet creamy chocolate chips for cookies and traybakes',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440042',
    name: 'White Chocolate Chips',
    description: 'Cocoa butter chips for blondies and raspberry bakes',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440043',
    name: 'Lemons',
    description: 'Fresh citrus for lemon drizzle cake, curd, and zest',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440044',
    name: 'Oranges',
    description: 'Fresh citrus for zesting into chocolate cakes and biscuits',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440045',
    name: 'Bramley Apples',
    description: 'Tart cooking apples that break down softly in pies',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440046',
    name: 'Raisins',
    description: 'Dried sweet grapes for fruit cakes and oatmeal cookies',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440047',
    name: 'Sultanas',
    description: 'Golden dried grapes for scones and tea loaves',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440048',
    name: 'Walnuts',
    description: 'Earthy tree nuts for carrot cake and coffee cake',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440049',
    name: 'Pecans',
    description: 'Buttery nuts for pecan pie and caramel brownies',
  },
  {
    uuid: '550e8400-e29b-41d4-a716-446655440050',
    name: 'Desiccated Coconut',
    description: 'Finely shredded dried coconut for macaroons and traybakes',
  },
]

const byUuid = new Map(INGREDIENT_CATALOGUE.map((ingredient) => [ingredient.uuid, ingredient]))

export const findIngredient = (uuid: string): CatalogueIngredient | undefined => byUuid.get(uuid)

//case-insensitive match on the name or description, alphabetical. An empty query lists everything
export const searchIngredients = (query: string): CatalogueIngredient[] => {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return INGREDIENT_CATALOGUE.filter((ingredient) => {
    const haystack = `${ingredient.name} ${ingredient.description}`.toLowerCase()
    return terms.every((term) => haystack.includes(term))
  }).sort((a, b) => a.name.localeCompare(b.name))
}
