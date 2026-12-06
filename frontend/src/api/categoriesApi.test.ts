import { describe, it, expect, vi, beforeEach } from "vitest";
import { http } from "./http";
import { categoriesApi } from "./categories";
import type { Category } from "../types";
import type { AxiosResponse } from "axios";

vi.mock("./http", () => ({
  http: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe("categoriesApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockTask = {
    id: 1,
    name: "Teste",
    color: "#FFFFFFF",
  } as Category;

  it("index: deve buscar categorias", async () => {
    vi.mocked(http.get).mockResolvedValue({
      data: [mockTask],
    } as AxiosResponse<Category[]>);

    const result = await categoriesApi.index();

    expect(http.get).toHaveBeenCalledWith("/api/categories");

    expect(result).toEqual([mockTask]);
  });

  it("show: deve buscar uma categoria pelo ID", async () => {
    vi.mocked(http.get).mockResolvedValue({
      data: mockTask,
    } as AxiosResponse<Category>);

    const result = await categoriesApi.show(1);

    expect(http.get).toHaveBeenCalledWith("/api/categories/1");

    expect(result).toEqual(mockTask);
  });

  it("create: deve criar uma categoria", async () => {
    vi.mocked(http.post).mockResolvedValue({
      data: mockTask,
    } as AxiosResponse<Category>);

    const result = await categoriesApi.create(mockTask);

    expect(http.post).toHaveBeenCalledWith("/api/categories", mockTask);

    expect(result).toEqual(mockTask);
  });

  it("update: deve atualizar uma categoria", async () => {
    vi.mocked(http.put).mockResolvedValue({
      data: mockTask,
    } as AxiosResponse<Category>);

    const result = await categoriesApi.update(1, mockTask);

    expect(http.put).toHaveBeenCalledWith("/api/categories/1", mockTask);

    expect(result).toEqual(mockTask);
  });

  it("destroy: deve excluir uma categoria", async () => {
    vi.mocked(http.delete).mockResolvedValue({
      data: null
    });

    const result = await categoriesApi.destroy(1);

    expect(http.delete).toHaveBeenCalledWith("/api/categories/1");
  });

});
