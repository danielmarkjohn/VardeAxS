import { describe, expect, it } from 'vitest';

import { DishKind } from '../../../DishKind';
import { MainIngredient } from '../../../MainIngredient';
import { registryRowById, registryRows } from '../../mealPlannerState';
import { aDish, dishId } from '../given/plans';

/*
 * The registry is a book somebody looks a dish up in. It is sorted by name and by nothing else — not
 * by how often a dish is made, not by when it was last made — because a book that reorders itself
 * according to the household's behaviour is one nobody can find anything in twice.
 */
describe('when reading the kitchen book and it is looked at alphabetically', () => {
    const dishes = [
        aDish(1, 'Ørretfilet'),
        aDish(2, 'Fårikål', {
            kind: DishKind.dinner,
            mainIngredients: MainIngredient.lamb,
            ingredients: 'lammekjøtt, kål, hel pepper',
        }),
        aDish(3, 'Boller', { kind: DishKind.baking }),
        aDish(4, 'Ådalsgryte'),
    ];

    const rows = registryRows(dishes, 'no');

    it('should collate the way a Norwegian reader expects, with å after z', () => {
        expect(rows.map(row => row.name)).toEqual(['Boller', 'Fårikål', 'Ørretfilet', 'Ådalsgryte']);
    });

    it('should decompose each dish’s tags once, where the bit tests can be specified', () => {
        expect(rows[1].tags.mainIngredients).toEqual(['lamb']);
    });

    it('should carry the ingredient note through as written', () => {
        expect(rows[1].ingredients).toBe('lammekjøtt, kål, hel pepper');
    });

    it('should name the kind for a dish that has one', () => {
        expect(rows.find(row => row.name === 'Fårikål')?.kind).toBe('dinner');
        expect(rows.find(row => row.name === 'Boller')?.kind).toBe('baking');
    });

    it('should find one dish by the id a Tag command carries', () => {
        expect(registryRowById(rows, dishId(2))?.name).toBe('Fårikål');
    });

    it('should find nothing for a dish that is not there, and nothing for no id at all', () => {
        expect(registryRowById(rows, dishId(99))).toBeUndefined();
        expect(registryRowById(rows, undefined)).toBeUndefined();
    });

    it('should be empty rather than broken before the observable has pushed', () => {
        expect(registryRows(undefined, 'no')).toEqual([]);
    });
});
