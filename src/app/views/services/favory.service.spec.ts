import { TestBed } from '@angular/core/testing';

import { FavoryService } from './favory.service';

describe('FavoryService', () => {
  let service: FavoryService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FavoryService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
