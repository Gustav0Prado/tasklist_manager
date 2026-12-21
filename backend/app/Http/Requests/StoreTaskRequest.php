<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTaskRequest extends FormRequest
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
            'title'             => ['required', 'string', 'max:120'],
            'notes'             => ['nullable', 'string'],
            'category_id'       => [
                'nullable',
                Rule::exists('categories', 'id')->where(
                    'user_id',
                    $this->user()?->getKey(),
                ),
            ],
            'date'              => ['nullable', 'date_format:Y-m-d', 'required_if:recurrence_type,monthly'],
            'time'              => ['nullable', 'date_format:H:i'],
            'recurrence_type'   => ['required', Rule::in(['none', 'daily', 'weekly', 'monthly'])],
            'recurrence_days'   => ['required_if:recurrence_type,weekly', 'nullable', 'array', 'min:1'],
            'recurrence_days.*' => ['integer', 'between:0,6']
        ];
    }

    public function messages(): array
    {
        return [
            'date.date_format' => 'A data informada é inválida ou não existe.',
        ];
    }
}
