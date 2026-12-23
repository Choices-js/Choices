import { Options } from '../interfaces';
import { Searcher, SearchResult } from '../interfaces/search';
import { unwrapStringForSearch } from '../lib/utils';

export class SearchByPrefixFilter<T extends object> implements Searcher<T> {
  _fields: string[];

  _haystack: T[] = [];

  constructor(config: Options) {
    this._fields = config.searchFields;
  }

  index(data: T[]): void {
    this._haystack = data;
  }

  reset(): void {
    this._haystack = [];
  }

  isEmptyIndex(): boolean {
    return !this._haystack.length;
  }

  search(_needle: string): SearchResult<T>[] {
    const fields = this._fields;
    if (!fields || !fields.length || !_needle) {
      return [];
    }
    const needle = _needle.toLowerCase();

    return this._haystack
      .filter((obj) =>
        fields.some((field) => field in obj && unwrapStringForSearch(obj[field]).toLowerCase().startsWith(needle)),
      )
      .map((value, index): SearchResult<T> => {
        return {
          item: value,
          score: index,
          rank: index + 1,
        };
      });
  }
}
