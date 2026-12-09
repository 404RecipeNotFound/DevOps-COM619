//The ingredients a recipe can use, copied from the backend's seed data (db/changelog/changelogs/data/ingredients.csv).
//Saving a recipe needs each ingredient's uuid, and the backend has no endpoint to look them up yet. Once it does,
//this file can go and findIngredient can search that list instead.
export interface Ingredient {
  uuid: string
  name: string
}

export const INGREDIENTS: Ingredient[] = [
  { uuid: '550e8400-e29b-41d4-a716-446655440001', name: 'All-Purpose Flour' },
  { uuid: '550e8400-e29b-41d4-a716-446655440002', name: 'Cake Flour' },
  { uuid: '550e8400-e29b-41d4-a716-446655440003', name: 'Self-Raising Flour' },
  { uuid: '550e8400-e29b-41d4-a716-446655440004', name: 'Wholemeal Flour' },
  { uuid: '550e8400-e29b-41d4-a716-446655440005', name: 'Almond Flour' },
  { uuid: '550e8400-e29b-41d4-a716-446655440006', name: 'Cornstarch' },
  { uuid: '550e8400-e29b-41d4-a716-446655440007', name: 'Rolled Oats' },
  { uuid: '550e8400-e29b-41d4-a716-446655440008', name: 'Caster Sugar' },
  { uuid: '550e8400-e29b-41d4-a716-446655440009', name: 'Granulated Sugar' },
  { uuid: '550e8400-e29b-41d4-a716-446655440010', name: 'Icing Sugar' },
  { uuid: '550e8400-e29b-41d4-a716-446655440011', name: 'Light Brown Sugar' },
  { uuid: '550e8400-e29b-41d4-a716-446655440012', name: 'Dark Brown Sugar' },
  { uuid: '550e8400-e29b-41d4-a716-446655440013', name: 'Demerara Sugar' },
  { uuid: '550e8400-e29b-41d4-a716-446655440014', name: 'Golden Syrup' },
  { uuid: '550e8400-e29b-41d4-a716-446655440015', name: 'Honey' },
  { uuid: '550e8400-e29b-41d4-a716-446655440016', name: 'Maple Syrup' },
  { uuid: '550e8400-e29b-41d4-a716-446655440017', name: 'Unsalted Butter' },
  { uuid: '550e8400-e29b-41d4-a716-446655440018', name: 'Salted Butter' },
  { uuid: '550e8400-e29b-41d4-a716-446655440019', name: 'Vegetable Shortening' },
  { uuid: '550e8400-e29b-41d4-a716-446655440020', name: 'Neutral Vegetable Oil' },
  { uuid: '550e8400-e29b-41d4-a716-446655440021', name: 'Coconut Oil' },
  { uuid: '550e8400-e29b-41d4-a716-446655440022', name: 'Large Eggs' },
  { uuid: '550e8400-e29b-41d4-a716-446655440023', name: 'Whole Milk' },
  { uuid: '550e8400-e29b-41d4-a716-446655440024', name: 'Double Cream' },
  { uuid: '550e8400-e29b-41d4-a716-446655440025', name: 'Buttermilk' },
  { uuid: '550e8400-e29b-41d4-a716-446655440026', name: 'Sour Cream' },
  { uuid: '550e8400-e29b-41d4-a716-446655440027', name: 'Cream Cheese' },
  { uuid: '550e8400-e29b-41d4-a716-446655440028', name: 'Sweetened Condensed Milk' },
  { uuid: '550e8400-e29b-41d4-a716-446655440029', name: 'Baking Powder' },
  { uuid: '550e8400-e29b-41d4-a716-446655440030', name: 'Baking Soda' },
  { uuid: '550e8400-e29b-41d4-a716-446655440031', name: 'Cream of Tartar' },
  { uuid: '550e8400-e29b-41d4-a716-446655440032', name: 'Fine Sea Salt' },
  { uuid: '550e8400-e29b-41d4-a716-446655440033', name: 'Vanilla Extract' },
  { uuid: '550e8400-e29b-41d4-a716-446655440034', name: 'Almond Extract' },
  { uuid: '550e8400-e29b-41d4-a716-446655440035', name: 'Ground Cinnamon' },
  { uuid: '550e8400-e29b-41d4-a716-446655440036', name: 'Ground Nutmeg' },
  { uuid: '550e8400-e29b-41d4-a716-446655440037', name: 'Ground Ginger' },
  { uuid: '550e8400-e29b-41d4-a716-446655440038', name: 'Mixed Spice' },
  { uuid: '550e8400-e29b-41d4-a716-446655440039', name: 'Cocoa Powder' },
  { uuid: '550e8400-e29b-41d4-a716-446655440040', name: 'Dark Chocolate Chips' },
  { uuid: '550e8400-e29b-41d4-a716-446655440041', name: 'Milk Chocolate Chips' },
  { uuid: '550e8400-e29b-41d4-a716-446655440042', name: 'White Chocolate Chips' },
  { uuid: '550e8400-e29b-41d4-a716-446655440043', name: 'Lemons' },
  { uuid: '550e8400-e29b-41d4-a716-446655440044', name: 'Oranges' },
  { uuid: '550e8400-e29b-41d4-a716-446655440045', name: 'Bramley Apples' },
  { uuid: '550e8400-e29b-41d4-a716-446655440046', name: 'Raisins' },
  { uuid: '550e8400-e29b-41d4-a716-446655440047', name: 'Sultanas' },
  { uuid: '550e8400-e29b-41d4-a716-446655440048', name: 'Walnuts' },
  { uuid: '550e8400-e29b-41d4-a716-446655440049', name: 'Pecans' },
  { uuid: '550e8400-e29b-41d4-a716-446655440050', name: 'Desiccated Coconut' },
]

//matches however they typed it, e.g. "caster sugar" finds "Caster Sugar"
export const findIngredient = (name: string): Ingredient | undefined =>
  INGREDIENTS.find((ingredient) => ingredient.name.toLowerCase() === name.trim().toLowerCase())
