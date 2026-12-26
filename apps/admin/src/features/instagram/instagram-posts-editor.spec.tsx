import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as ZaUi from '@za/ui';
import { ApiError } from '@/lib/api/client';
import {
  useAddInstagramPostMutation,
  useRemoveInstagramPostMutation,
  type InstagramPost,
} from './api';
import { InstagramPostsEditor } from './instagram-posts-editor';

const showToastMock = jest.fn();

jest.mock('@za/ui', () => {
  const actual = jest.requireActual<typeof ZaUi>('@za/ui');
  return { ...actual, useToast: () => ({ showToast: showToastMock }) };
});

jest.mock('./api', () => ({
  instagramImageUrl: (post: { imagePath: string }) =>
    `https://api.test/v1${post.imagePath}`,
  useAddInstagramPostMutation: jest.fn(),
  useRemoveInstagramPostMutation: jest.fn(),
}));

const LINK = 'https://www.instagram.com/p/ABC/';

function post(id: string, isVideo = false): InstagramPost {
  return {
    id,
    permalink: `https://www.instagram.com/p/${id}/`,
    isVideo,
    addedAt: '2026-12-26T10:00:00.000Z',
    imagePath: `/storefront/instagram/media/${id}`,
  };
}

function file(type: string, size = 10): File {
  const picture = new File(['x'], 'photo', { type });
  Object.defineProperty(picture, 'size', { value: size });
  return picture;
}

function choose(picture: File) {
  fireEvent.change(screen.getByTestId('instagram-picture-input'), {
    target: { files: [picture] },
  });
}

describe('InstagramPostsEditor', () => {
  const add = jest.fn();
  const remove = jest.fn();

  beforeEach(() => {
    showToastMock.mockClear();
    add.mockReset();
    remove.mockReset();
    (useAddInstagramPostMutation as jest.Mock).mockReturnValue({
      mutateAsync: add,
      isPending: false,
    });
    (useRemoveInstagramPostMutation as jest.Mock).mockReturnValue({
      mutateAsync: remove,
      isPending: false,
    });
    URL.createObjectURL = jest.fn(() => 'blob:preview');
    URL.revokeObjectURL = jest.fn();
  });

  it('needs both a picture and a link', async () => {
    render(<InstagramPostsEditor posts={[]} />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Add to the homepage' }),
    );

    expect(screen.getByText('Choose the post’s picture.')).toBeInTheDocument();
    expect(screen.getByText('Paste the link to the post.')).toBeInTheDocument();
    expect(add).not.toHaveBeenCalled();
  });

  it('adds a post, then clears the form', async () => {
    add.mockResolvedValue({ posts: [] });
    render(<InstagramPostsEditor posts={[]} />);
    const picture = file('image/jpeg');

    choose(picture);
    await userEvent.type(
      screen.getByLabelText('Link to the post'),
      ` ${LINK} `,
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Add to the homepage' }),
    );

    expect(add).toHaveBeenCalledWith({ link: LINK, picture });
    expect(screen.getByLabelText('Link to the post')).toHaveValue('');
    expect(
      screen.getByRole('button', { name: 'Choose a picture' }),
    ).toBeInTheDocument();
    expect(showToastMock).toHaveBeenCalledWith({
      tone: 'success',
      title: 'Added to the homepage',
    });
  });

  it('says why a picture can’t be used', () => {
    render(<InstagramPostsEditor posts={[]} />);

    choose(file('image/heic'));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'This kind of file can’t be used.',
    );
    choose(file('image/png', 10 * 1024 * 1024 + 1));
    expect(screen.getByRole('alert')).toHaveTextContent('over 10 MB');
    choose(file('image/png'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps what was entered when the API turns the link away', async () => {
    add.mockRejectedValue(
      new ApiError('INSTAGRAM_LINK_INVALID', 'Not a post link.', 400),
    );
    render(<InstagramPostsEditor posts={[]} />);

    choose(file('image/jpeg'));
    await userEvent.type(screen.getByLabelText('Link to the post'), 'nope');
    await userEvent.click(
      screen.getByRole('button', { name: 'Add to the homepage' }),
    );

    expect(await screen.findByText('Not a post link.')).toBeInTheDocument();
    expect(screen.getByLabelText('Link to the post')).toHaveValue('nope');
    expect(
      screen.getByRole('button', { name: 'Change the picture' }),
    ).toBeInTheDocument();
  });

  it('shows the homepage’s posts and removes one once confirmed', async () => {
    remove.mockResolvedValue({ posts: [] });
    render(<InstagramPostsEditor posts={[post('a'), post('b', true)]} />);

    expect(
      screen.getByText('On the homepage now (2 of 4)'),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText('Instagram post 1').closest('a'),
    ).toHaveAttribute('href', 'https://www.instagram.com/p/a/');
    expect(screen.getAllByText('Video')).toHaveLength(1);

    await userEvent.click(
      screen.getByRole('button', { name: 'Remove post 2' }),
    );
    expect(remove).not.toHaveBeenCalled();
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Remove',
      }),
    );

    expect(remove).toHaveBeenCalledWith('b');
  });
});
