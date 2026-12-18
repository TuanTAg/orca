import { describe, expect, it } from 'vitest'
import type { Repo } from '../../repository/repo-types'
import type { GroupHeaderRow } from '../row-types'
import { addHostSectionRows, shouldGroupSidebarByHost, type HostSectionOption } from './host-section-rows'

const local: Repo = {
  id: 'same-repo',
  path: '/local/project',
  displayName: 'Project',
  badgeColor: '#ffffff',
  addedAt: 0,
  executionHostId: 'local'
}
const remote: Repo = { ...local, path: '/remote/project', executionHostId: 'runtime:remote' }

const hostOptions: HostSectionOption[] = [
  { id: 'local', kind: 'local', label: 'Local', detail: '', health: 'local' },
  { id: 'runtime:remote', kind: 'runtime', label: 'Remote', detail: '', health: 'available' }
]
const header: GroupHeaderRow = {
  type: 'header',
  key: 'repo:same-repo',
  count: 2,
  icon: { kind: 'project' },
  repo: local,
  hostRepos: new Map([['local', local], ['runtime:remote', remote]]),
  hostWorktreeCounts: new Map([['local', 1], ['runtime:remote', 1]]),
  hostWorktreeIds: new Map([['local', ['local-workspace']], ['runtime:remote', ['remote-workspace']]])
}

describe('custom host-first Project view', () => {
  it('groups All hosts by host only in Project mode', () => {
    expect(shouldGroupSidebarByHost('repo', 'all', null)).toBe(true)
    for (const mode of ['none', 'workspace-status', 'pr-status'] as const) {
      expect(shouldGroupSidebarByHost(mode, 'all', null)).toBe(false)
      expect(shouldGroupSidebarByHost(mode, 'all', ['local', 'runtime:remote'])).toBe(true)
    }
    expect(shouldGroupSidebarByHost('repo', 'runtime:remote', null)).toBe(true)
  })

  it('renders the same logical project with the correct registration under each host', () => {
    const rows = addHostSectionRows({
      rows: [header],
      hostOptions,
      workspaceHostScope: 'all',
      visibleWorkspaceHostIds: null,
      defaultHostId: 'local',
      localHostLabel: 'Local',
      preferProjectGrouping: !shouldGroupSidebarByHost('repo', 'all', null)
    })
    expect(rows.map((row) => [row.type, 'hostId' in row ? row.hostId : null])).toEqual([
      ['host-header', 'local'],
      ['header', 'local'],
      ['host-header', 'runtime:remote'],
      ['header', 'runtime:remote']
    ])
    const projects = rows.filter((row): row is GroupHeaderRow => row.type === 'header')
    expect(projects.map((row) => [row.repo?.path, row.count, row.worktreeIds])).toEqual([
      ['/local/project', 1, ['local-workspace']],
      ['/remote/project', 1, ['remote-workspace']]
    ])
  })

  it('keeps the existing host order and collapsed host state', () => {
    const rows = addHostSectionRows({
      rows: [header],
      hostOptions: [...hostOptions].reverse(),
      workspaceHostScope: 'all',
      visibleWorkspaceHostIds: null,
      defaultHostId: 'local',
      localHostLabel: 'Local',
      collapsedHostKeys: new Set(['host:runtime:remote']),
      preferProjectGrouping: !shouldGroupSidebarByHost('repo', 'all', null)
    })
    expect(rows.map((row) => [row.type, 'hostId' in row ? row.hostId : null])).toEqual([
      ['host-header', 'runtime:remote'],
      ['host-header', 'local'],
      ['header', 'local']
    ])
  })

  it('preserves project sorting within each ordered host section', () => {
    const localSecond = { ...local, id: 'second-repo', path: '/local/second', displayName: 'Second' }
    const remoteSecond = { ...remote, id: 'second-repo', path: '/remote/second', displayName: 'Second' }
    const secondHeader: GroupHeaderRow = {
      ...header,
      key: 'repo:second-repo',
      repo: localSecond,
      hostRepos: new Map([['local', localSecond], ['runtime:remote', remoteSecond]]),
      hostWorktreeIds: new Map([['local', ['local-second']], ['runtime:remote', ['remote-second']]])
    }
    const rows = addHostSectionRows({
      rows: [secondHeader, header],
      hostOptions: [...hostOptions].reverse(),
      workspaceHostScope: 'all',
      visibleWorkspaceHostIds: null,
      defaultHostId: 'local',
      localHostLabel: 'Local',
      preferProjectGrouping: !shouldGroupSidebarByHost('repo', 'all', null)
    })
    expect(rows.map((row) => [row.type, row.key])).toEqual([
      ['host-header', 'host:runtime:remote'],
      ['header', 'repo:second-repo'],
      ['header', 'repo:same-repo'],
      ['host-header', 'host:local'],
      ['header', 'repo:second-repo'],
      ['header', 'repo:same-repo']
    ])
  })

  it('keeps single-host filtering and localizes the project header', () => {
    const rows = addHostSectionRows({
      rows: [header],
      hostOptions,
      workspaceHostScope: 'runtime:remote',
      visibleWorkspaceHostIds: ['runtime:remote'],
      defaultHostId: 'local',
      localHostLabel: 'Local',
      preferProjectGrouping: false
    })
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ type: 'header', hostId: 'runtime:remote', repo: remote })
  })

  it('retains the existing flat view outside Project mode', () => {
    const rows = addHostSectionRows({
      rows: [header],
      hostOptions,
      workspaceHostScope: 'all',
      visibleWorkspaceHostIds: null,
      defaultHostId: 'local',
      localHostLabel: 'Local',
      preferProjectGrouping: !shouldGroupSidebarByHost('none', 'all', null)
    })
    expect(rows).toEqual([header])
  })
})
