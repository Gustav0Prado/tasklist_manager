<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCategoryRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => [
                'sometimes',
                'string',
                'max:40',
                Rule::unique('categories', 'name')
                    ->where('user_id', $this->user()?->getKey())
                    ->ignore($this->route('category')),
            ],
            'color' => ['sometimes', 'string', 'size:7', 'regex:/^#[0-9a-fA-F]{6}$/'],
        ];
    }
}
