import { Options } from '../interfaces';
import { Searcher, SearchResult } from '../interfaces/search';
import { normaliseForSearch } from '../lib/utils';

export class SearchByPrefixFilter<T extends object> implements Searcher<T> {
  _fields: string[];

  _ignoreAccents: boolean;

  _haystack: T[] = [];

  constructor(config: Options) {
    this._fields = config.searchFields;
    this._ignoreAccents = config.searchIgnoreAccents;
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
    const ignoreAccents = this._ignoreAccents;
    const needle = normaliseForSearch(_needle, ignoreAccents);

    return this._haystack
      .filter((obj) =>
        fields.some((field) => field in obj && normaliseForSearch(obj[field], ignoreAccents).startsWith(needle)),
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
