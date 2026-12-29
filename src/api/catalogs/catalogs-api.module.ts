import { Module } from '@nestjs/common';
import { CatalogsModule } from '../../modules/catalogs/catalogs.module.js';
import { CategoriesController } from './categories.controller.js';

@Module({ imports: [CatalogsModule], controllers: [CategoriesController] })
export class CatalogsApiModule {}
