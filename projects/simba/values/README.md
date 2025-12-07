# @simba/values

A powerful and flexible library for generating and manipulating values using a template-based system. It supports variable extraction from context, random value generation, arithmetic operations, and custom string manipulations.

## 🚀 Getting Started

1.  **Install the library** (if not already installed via workspace).
2.  **Import the Module**:
    ```typescript
    import { SimbaValuesModule } from '@simba/values';

    @NgModule({
      imports: [
        SimbaValuesModule.forRoot()
      ]
    })
    export class AppModule { }
    ```
3.  **Inject the Service**:
    ```typescript
    import { ValuesService } from '@simba/values';

    export class MyComponent {
      constructor(private valuesService: ValuesService) {}

      generate() {
        const template = 'Hello $name, your lucky number is {{rand-num(1, 100)}}';
        const context = { name: 'Simba' };
        
        const result = this.valuesService.process(template, context);
        console.log(result); // "Hello Simba, your lucky number is 42"
      }
    }
    ```

## 🧠 Core Concepts

### 1. Variables
Variables are placeholders replaced by values from the provided `context` object.
*   **Syntax**: `$variableName` or `$nested.property.path`
*   **Example**: `Hello $user.name` with context `{ user: { name: 'Alice' } }` -> "Hello Alice"

### 2. Generators
Generators are functions embedded in double curly braces `{{...}}` that produce a value.
*   **Syntax**: `{{generatorName(params): template}}`
    *   `generatorName`: The ID of the generator (e.g., `math`, `rand-num`).
    *   `params`: Optional arguments inside `()`.
    *   `template`: Optional content after `:`, often used as an expression or sub-template.

## 🛠 Built-in Generators

| Generator | Syntax / Example | Description |
| :--- | :--- | :--- |
| **Random Number** | `{{rand-num(min, max)}}`<br>`{{rand-num(10, 20)}}` | Generates a random integer between min and max (inclusive). |
| **Random String** | `{{rand-str(length)}}`<br>`{{rand-str(12)}}` | Generates a random alphanumeric string of specified length. |
| **Math** | `{{math: expression}}`<br>`{{math: $a + $b * 10}}` | Evaluates arithmetic expressions. Supports variables. |
| **Format** | `{{format(key:val): template}}`<br>`{{format(p:Loop): Item $p}}` | Localizes variables into the template scope. |
| **Custom** | `{{custom: FUNC(args)}}`<br>`{{custom: UPPER($name)}}` | Executes custom string functions: `UPPER`, `LOWER`, `CONCAT`, `SUBSTR`, `TRIM`, `LEN`. |
| **JSON** | `{{json: $variable}}`<br>`{{json: $data}}` | Serializes a context variable (object/array) to a JSON string. |

## 🏗 Architecture

The library is designed to be modular and extensible.

*   **`ValuesService`**: The main entry point. It tokenizes the input string, resolving recursion (generators inside generators) and replacing variables.
*   **`ValuesRegistryService`**: Manages the available generators and the default variable extractor. You can use this to add your own behaviors.
*   **`ValueGenerator` (Interface)**: Implement this to create custom logic.
*   **`ValueExtractor` (Interface)**: Implement this to change how variables like `$foo` are retrieved from the context (e.g., from a Redux store or a Map).

## 🔌 Extending the Library

### Adding a Custom Generator

1.  **Implement `ValueGenerator`**:
    ```typescript
    import { ValueGenerator, GeneratorOptions, GenerationContext } from '@simba/values';

    export class MyDateGenerator implements ValueGenerator {
      name = 'date'; // {{date(...)}}

      generate(options: GeneratorOptions, context: GenerationContext): any {
        // options.params might be 'YYYY-MM-DD'
        return new Date().toISOString(); 
      }
    }
    ```
2.  **Register it**:
    ```typescript
    constructor(private registry: ValuesRegistryService) {
      registry.registerGenerator(new MyDateGenerator());
    }
    ```

### Custom Variable Extraction

If your context isn't a simple JSON object, you can override the extractor.

```typescript
export class MapExtractor implements ValueExtractor {
  extract(path: string, context: any): any {
    return context.get(path);
  }
}

// Register it
registry.registerDefaultExtractor(new MapExtractor());
```

## 🧪 Testing

The library comes with built-in tests for all standard generators. Use `ng test @simba/values` to run them.
