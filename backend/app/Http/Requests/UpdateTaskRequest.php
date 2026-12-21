<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTaskRequest extends FormRequest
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
            'title'             => ['sometimes', 'required', 'string', 'max:120'],
            'notes'             => ['sometimes', 'nullable', 'string'],
            'category_id'       => [
                'sometimes',
                'nullable',
                Rule::exists('categories', 'id')->where(
                    'user_id',
                    $this->user()?->getKey(),
                ),
            ],
            'date'              => [
                'nullable',
                'date_format:Y-m-d',
                Rule::requiredIf(function () {
                    if ($this->input('recurrence_type') !== 'monthly') {
                        return false;
                    }

                    if ($this->has('date')) {
                        return ! $this->filled('date');
                    }

                    return $this->route('task')?->date === null;
                }),
            ],
            'time'              => ['sometimes', 'nullable', 'date_format:H:i'],
            'recurrence_type'   => ['sometimes', 'required', Rule::in(['none', 'daily', 'weekly', 'monthly'])],
            'recurrence_days'   => ['required_if:recurrence_type,weekly', 'nullable', 'array', 'min:1'],
            'recurrence_days.*' => ['integer', 'between:0,6'],
        ];
    }
}
