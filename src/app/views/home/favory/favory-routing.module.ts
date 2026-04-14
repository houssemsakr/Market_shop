import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FavoryComponent } from './favory/favory.component';

const routes: Routes = [
  {path:'',component:FavoryComponent}
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FavoryRoutingModule { }
