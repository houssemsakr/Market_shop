// products.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Product {
  id?: number; 
  name: string;
  description: string;
  price: number;
  inStock: boolean;
   discount?: number;
    originalPrice?: number; // Nouvelle propriété - prix avant réduction
  isNew?: boolean;
  image: string;
  category: {
    id: number;
    name: string;
    description?: string;
    image?: string;
  };
  vendeur?: any;
}


@Injectable({
  providedIn: 'root'
})
export class ProductsService {
  private apiUrl = 'http://localhost:8080/products';

  constructor(private http: HttpClient) { }

  // CREATE - Simple (sans image)
  addProduct(product: Product): Observable<Product> {
    return this.http.post<Product>(`${this.apiUrl}/add`, product);
  }

  // CREATE - Avec FormData
  addProductWithFormData(
    idcategory: number,
    idVendeur: number,
    formData: FormData
  ): Observable<Product> {
    return this.http.post<Product>(
      `${this.apiUrl}/addproductbycategorie/${idcategory}/${idVendeur}`,
      formData
    );
  }

  // CREATE - Avec image
  addProductWithImage(
    idcategory: number,
    idVendeur: number,
    product: Product,
    imageFile: File
  ): Observable<Product> {
    const formData = new FormData();
    
    const productData = {
      name: product.name,
      description: product.description,
      price: product.price,
      inStock: product.inStock !== undefined ? product.inStock : true,
      image: product.image || '',
    };
    
    formData.append('products', new Blob([JSON.stringify(productData)], {
      type: 'application/json'
    }));
    
    formData.append('imageFile', imageFile, imageFile.name);
    
    return this.http.post<Product>(
      `${this.apiUrl}/addproductbycategorie/${idcategory}/${idVendeur}`,
      formData
    );
  }

  // GET PRODUCT COUNT
  getProductCount(): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/count`);
  }

  // READ ALL
  getAllProducts(): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.apiUrl}/productList`);
  }

  // READ BY ID
  getProductById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/${id}`);
  }

  // UPDATE
  updateProduct(id: number, product: Product): Observable<Product> {
    return this.http.put<Product>(`${this.apiUrl}/update/${id}`, product);
  }

  // DELETE
  deleteProduct(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/delete/${id}`);
  }

  // GET BY VENDEUR
  getProductsByVendeur(vendeurId: number): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.apiUrl}/by-vendeur/${vendeurId}`);
  }

  // GET BY NAME
  getProductsByName(name: string): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.apiUrl}/nameproducts/${name}`);
  }

  // GET PRODUCTS BY CATEGORY
  getProductsByCategory(categoryId: number): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.apiUrl}/by-category/${categoryId}`);
  }
}