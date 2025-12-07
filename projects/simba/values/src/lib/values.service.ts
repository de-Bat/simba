import { Injectable } from '@angular/core';
import { ValuesRegistryService } from './registries/values-registry.service';
import { GenerationContext, ValueResolver, GeneratorOptions } from './models';
import { PathExtractor } from './extractors/path.extractor';

@Injectable({
  providedIn: 'root'
})
export class ValuesService {

  constructor(private registry: ValuesRegistryService) {
    if (!this.registry.getDefaultExtractor()) {
      this.registry.registerDefaultExtractor(new PathExtractor());
    }
  }

  process(template: any, context: GenerationContext = {}): any {
    if (typeof template === 'string') {
      return this.processString(template, context);
    } else if (Array.isArray(template)) {
      return template.map(item => this.process(item, context));
    } else if (typeof template === 'object' && template !== null) {
      const result: any = {};
      for (const key in template) {
        if (Object.prototype.hasOwnProperty.call(template, key)) {
          result[key] = this.process(template[key], context);
        }
      }
      return result;
    }
    return template;
  }

  private processString(template: string, context: GenerationContext): string {
    if (!template) return '';
    let result = template;

    // 1. Process Generators (Innermost first)
    // We loop until no more {{...}} patterns are found.
    // To avoid infinite loops (e.g. generator returning '{{...}}'), we can limit iterations, 
    // but standard practice is assuming generators resolve to non-generator values.

    let pattern = /\{\{([^{}]*)\}\}/;
    let match = pattern.exec(result);
    let limit = 100; // Safety break

    while (match && limit > 0) {
      const fullMatch = match[0];
      const content = match[1]; // content inside {{ }}

      const replacement = this.executeGenerator(content, fullMatch, context);

      // Replace the FIRST occurrence found by exec
      result = result.replace(fullMatch, String(replacement));

      match = pattern.exec(result);
      limit--;
    }

    // 2. Process Variables
    result = this.resolveVariables(result, context);

    return result;
  }

  // Allow resolving variables explicitly
  private resolveVariables = (text: string, context: GenerationContext): string => {
    // Match $variable or $path.to.variable, handling basic escaping \$
    // Regex matches: (optional backslash) $ (varname)
    return text.replace(/(\\)?\$([a-zA-Z0-9_.]+)/g, (match, escapeChar, path) => {
      // If preceded by backslash, it is escaped. Return original string without the backslash (unescape) 
      // OR return the literal match including backslash?
      // "this is \$var" -> "this is $var" (literal dollar).
      if (escapeChar === '\\') {
        return '$' + path;
      }

      const extractor = this.registry.getDefaultExtractor();
      const value = extractor?.extract(path, context);
      return value !== undefined && value !== null ? String(value) : '';
    });
  }

  private executeGenerator(content: string, fullMatch: string, context: GenerationContext): any {
    // Parse name, args, template
    // Syntax: name(args):template or name:template or name(args) or name
    // Regex: ^([\w-]+)(?:\((.*?)\))?(?::(.*))?$
    const parts = content.match(/^([\w-]+)(?:\((.*?)\))?(?::(.*))?$/);

    if (!parts) {
      return fullMatch; // Could not parse, return original
    }

    const name = parts[1];
    const params = parts[2] || '';
    const template = parts[3] || '';

    const generator = this.registry.getGenerator(name);
    if (!generator) {
      console.warn(`Generator '${name}' not found.`);
      return fullMatch;
    }

    const options: GeneratorOptions = {
      params,
      template,
      fullMatch,
      resolver: (val, ctx) => this.process(val, ctx) // Pass the full process capability for recursion
    };

    try {
      return generator.generate(options, context);
    } catch (e) {
      console.error(`Error in generator '${name}':`, e);
      return `ERROR:${name}`;
    }
  }
}
