<?php

namespace {NAMESPACE};

use Model\Model;

defined('ROOTPATH') or die('Direct script access denied');

class {CLASS_NAME} extends Model
{
    protected string $table = '{TABLE_NAME}';

    protected array $fillableInsert = ['name', 'description'];
    protected array $fillableUpdate = ['name', 'description'];

    public function insert(array $data): bool
    {
        $data = $this->filterInsertData($data);
        if (!$data) {
            $this->reset();
            return false;
        }
        return parent::insert($data);
    }

    public function update(array $data): int
    {
        $data = $this->filterUpdateData($data);
        if (!$data) {
            $this->reset();
            return 0;
        }
        return parent::update($data);
    }

    public function upsert(array $rows, array $conflictColumns, array $updateColumns = []): int
    {
        if (!$rows) {
            return 0;
        }
        if (!$conflictColumns) {
            throw new \InvalidArgumentException('Upsert requires conflict columns.');
        }
        $columns = null;
        foreach ($rows as $index => $row) {
            $rows[$index] = $this->filterInsertData($row);
            $columns ??= array_keys($rows[$index]);
            if (!$columns || count($columns) !== count($rows[$index]) ||
                array_diff($columns, array_keys($rows[$index]))) {
                throw new \InvalidArgumentException('Upsert rows must have matching allowed columns.');
            }
            $rows[$index] = array_replace(array_flip($columns), $rows[$index]);
        }
        if (array_diff($conflictColumns, $columns) || array_diff($updateColumns, $columns)) {
            throw new \InvalidArgumentException('Upsert keys must be allowed and present in the rows.');
        }
        $permitted = $this->fillableUpdate ?: $columns;
        if ($updateColumns && array_diff($updateColumns, $permitted)) {
            throw new \InvalidArgumentException('An upsert update column is not permitted.');
        }
        if (!$updateColumns) {
            $updateColumns = array_values(array_intersect(array_diff($columns, $conflictColumns), $permitted));
        }
        if (!$updateColumns) {
            throw new \InvalidArgumentException('No permitted columns to update on conflict.');
        }
        return parent::upsert($rows, $conflictColumns, $updateColumns);
    }

    public function prepareInsertData(array $fields): array
    {
        return $this->filterInsertData($fields);
    }

    public function prepareUpdateData(array $fields): array
    {
        return $this->filterUpdateData($fields);
    }

    public function getAll(): array
    {
        return $this->get();
    }

    public function findById(int $id): ?object
    {
        return $this->where('id', '=', $id)->first();
    }

    public function getLatest(int $limit = 10): array
    {
        return $this->orderBy('id', 'DESC')->limit(max(1, $limit))->get();
    }

    public function getPage(int $perPage = 15, int $page = 1): array
    {
        return $this->paginate(max(1, $perPage), max(1, $page));
    }

    public function countAll(): int
    {
        return $this->count();
    }

    public function createRecord(array $fields): bool
    {
        return $this->insert($fields);
    }

    public function updateById(int $id, array $fields): int
    {
        return $this->where('id', '=', $id)->update($fields);
    }

    public function deleteById(int $id): int
    {

        return $this->where('id', '=', $id)->delete();
    }

    public function getAllOrdered(
        string $orderBy = 'id',
        string $direction = 'DESC',
        int $limit = 20,
        int $offset = 0
    ): array {

        if (!in_array($orderBy, ['id', 'name', 'description', 'date_created'], true)) {
            $orderBy = 'id';
        }
        $direction = strtoupper($direction) === 'ASC' ? 'ASC' : 'DESC';
        return $this->orderBy($orderBy, $direction)
            ->limit(max(1, $limit))
            ->offset(max(0, $offset))
            ->get();
    }
}
